/**
 * Controller Auction - Đấu giá sản phẩm (Proxy Auto-bid chuẩn eBay + Chốt phiên thắng đấu giá)
 */
const Product = require('../models/Product');
const Inventory = require('../models/Inventory');
const AuctionBid = require('../models/AuctionBid');
const AppError = require('../utils/AppError');
const { createNotification } = require('../utils/notify');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');

const round2 = (n) => Math.round(Number(n) * 100) / 100;

// Nấc tăng giá theo bảng bid increment của eBay (USD).
const getBidIncrement = (price) => {
    const value = Number(price) || 0;
    if (value < 1) return 0.05;
    if (value < 5) return 0.25;
    if (value < 25) return 0.5;
    if (value < 100) return 1;
    if (value < 250) return 2.5;
    if (value < 500) return 5;
    if (value < 1000) return 10;
    if (value < 2500) return 25;
    if (value < 5000) return 50;
    return 100;
};

const maskUsername = (name = '') => {
    const s = String(name || 'user');
    if (s.length <= 2) return `${s[0] || 'u'}***`;
    return `${s[0]}***${s[s.length - 1]}`;
};

exports.getAuctions = async (req, res) => {
    const { page, limit, skip } = getPagination(req.query, 12, 48);
    const filter = { status: 'active', isAuction: true };
    if (req.query.onlyLive === 'true') {
        filter.auctionEndTime = { $gt: new Date() };
    }

    const [products, total] = await Promise.all([
        Product.find(filter)
            .select('title price images categoryId avgRating numReviews isAuction auctionEndTime startingPrice currentBid buyItNowPrice bidCount auctionWinnerOrderId createdAt')
            .populate('categoryId', 'name')
            .sort({ auctionEndTime: 1, createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        Product.countDocuments(filter),
    ]);

    const inventories = await Inventory.find({ productId: { $in: products.map((p) => p._id) } })
        .select('productId quantity')
        .lean();
    const stockMap = new Map(inventories.map((i) => [String(i.productId), i.quantity]));

    res.json({
        success: true,
        data: {
            items: products.map((p) => ({ ...p, stock: stockMap.get(String(p._id)) ?? 0 })),
            pagination: buildPaginationMeta(page, limit, total),
        },
    });
};

exports.getBidsByProduct = async (req, res) => {
    const { productId } = req.params;
    const product = await Product.findOne({ _id: productId, status: 'active' })
        .select('isAuction auctionEndTime startingPrice currentBid buyItNowPrice bidCount highestBidder auctionWinnerOrderId +maxBidAmount')
        .lean();
    if (!product) throw new AppError(404, 'Không tìm thấy sản phẩm');

    const bids = await AuctionBid.find({ productId })
        .populate('userId', 'username')
        .sort({ bidAmount: -1, bidDate: -1 })
        .limit(50)
        .lean();

    const currentUserId = req.user ? String(req.user._id) : null;
    const isHighestBidder = currentUserId ? String(product.highestBidder) === currentUserId : false;
    const ended = product.auctionEndTime ? new Date(product.auctionEndTime) <= new Date() : false;

    const items = bids.map((b) => ({
        _id: b._id,
        bidAmount: b.bidAmount,
        bidDate: b.bidDate,
        isWinning: b.isWinning,
        isAutoBid: !!b.isAutoBid,
        status: b.status,
        bidder: maskUsername(b.userId?.username),
        isMine: currentUserId ? String(b.userId?._id) === currentUserId : false,
    }));

    res.json({
        success: true,
        data: {
            items,
            summary: {
                isAuction: product.isAuction,
                auctionEndTime: product.auctionEndTime,
                ended,
                startingPrice: product.startingPrice ?? product.price,
                currentBid: product.currentBid ?? product.startingPrice ?? product.price,
                bidCount: product.bidCount || 0,
                buyItNowPrice: product.buyItNowPrice || null,
                isHighestBidder,
                myMaxBid: isHighestBidder ? product.maxBidAmount ?? product.currentBid : null,
                auctionWinnerOrderId: product.auctionWinnerOrderId || null,
                canPayWonAuction: ended && isHighestBidder && !product.auctionWinnerOrderId,
            },
        },
    });
};

exports.placeBid = async (req, res) => {
    const { productId } = req.params;
    // eBay luôn hiểu số tiền buyer nhập là mức tối đa ẩn (proxy bidding).
    const autoBid = true;
    const rawAmount = Number(req.body.bidAmount);
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
        throw new AppError(400, 'Số tiền đặt giá không hợp lệ');
    }
    const bidAmount = round2(rawAmount);

    const product = await Product.findOne({ _id: productId, status: 'active' }).select('+maxBidAmount').lean();
    if (!product) throw new AppError(404, 'Không tìm thấy sản phẩm');
    if (!product.isAuction) throw new AppError(400, 'Sản phẩm này không phải phiên đấu giá');
    const now = new Date();
    if (!product.auctionEndTime || new Date(product.auctionEndTime) <= now) {
        throw new AppError(400, 'Phiên đấu giá đã kết thúc');
    }
    if (String(product.sellerId) === String(req.user._id)) {
        throw new AppError(403, 'Bạn không thể tự đặt giá cho sản phẩm của chính mình');
    }

    const hasBids = (product.bidCount || 0) > 0 && product.highestBidder;

    // Trường hợp 1: Người đầu tiên đặt giá
    if (!hasBids) {
        const startMin = Math.max(round2(product.startingPrice ?? product.price ?? 0.01), 0.01);
        if (bidAmount < startMin) throw new AppError(400, `Giá đặt tối thiểu là $${startMin.toFixed(2)}`);
        const visibleBid = autoBid ? startMin : bidAmount;

        const updated = await Product.findOneAndUpdate(
            {
                _id: productId,
                isAuction: true,
                status: 'active',
                auctionEndTime: { $gt: now },
                $or: [{ bidCount: 0 }, { bidCount: { $exists: false } }],
            },
            {
                $set: { currentBid: visibleBid, maxBidAmount: bidAmount, highestBidder: req.user._id },
                $inc: { bidCount: 1 },
            },
            { new: true }
        ).lean();
        if (!updated) throw new AppError(409, 'Giá đấu vừa thay đổi, vui lòng thử lại');

        const newBid = await AuctionBid.create({
            productId,
            userId: req.user._id,
            bidAmount: visibleBid,
            maxBid: bidAmount,
            isAutoBid: autoBid,
            bidDate: now,
            isWinning: true,
            status: 'winning',
        });

        return res.status(201).json({
            success: true,
            message: autoBid ? `Đã kích hoạt đặt giá tự động tối đa $${bidAmount.toFixed(2)}!` : 'Đặt giá thành công!',
            data: { bid: newBid, currentBid: updated.currentBid, bidCount: updated.bidCount, myMaxBid: bidAmount },
        });
    }

    // Trường hợp 2: Người đang dẫn đầu nâng mức giá tối đa của chính mình
    if (String(product.highestBidder) === String(req.user._id)) {
        const currentMax = round2(product.maxBidAmount ?? product.currentBid ?? 0);
        if (bidAmount <= currentMax) {
            throw new AppError(400, `Giá tối đa mới phải cao hơn mức tối đa hiện tại của bạn ($${currentMax.toFixed(2)})`);
        }

        const updated = await Product.findOneAndUpdate(
            { _id: productId, highestBidder: req.user._id, status: 'active', auctionEndTime: { $gt: now } },
            { $set: { maxBidAmount: bidAmount } },
            { new: true }
        ).lean();
        if (!updated) throw new AppError(409, 'Trạng thái đấu giá vừa thay đổi, vui lòng thử lại');

        return res.status(201).json({
            success: true,
            message: `Đã nâng mức giá tối đa tự động của bạn lên $${bidAmount.toFixed(2)}!`,
            data: { currentBid: updated.currentBid, bidCount: updated.bidCount, myMaxBid: bidAmount },
        });
    }

    // Trường hợp 3: Người mua khác đặt giá cạnh tranh với người đang dẫn đầu
    const currentVisible = round2(product.currentBid ?? product.startingPrice ?? product.price ?? 0);
    const increment = getBidIncrement(currentVisible);
    const minNext = round2(currentVisible + increment);
    if (bidAmount < minNext) {
        throw new AppError(400, `Giá đặt tối thiểu là $${minNext.toFixed(2)}`);
    }

    const leaderId = product.highestBidder;
    const leaderMax = round2(product.maxBidAmount ?? currentVisible);

    // 3a. Giá đặt mới <= giá trần Proxy của người dẫn đầu -> người dẫn đầu tự động giữ ngôi đầu
    if (bidAmount <= leaderMax) {
        const autoVisible = bidAmount === leaderMax ? leaderMax : Math.min(leaderMax, round2(bidAmount + increment));
        const updated = await Product.findOneAndUpdate(
            { _id: productId, highestBidder: leaderId, currentBid: product.currentBid, status: 'active', auctionEndTime: { $gt: now } },
            { $set: { currentBid: autoVisible }, $inc: { bidCount: 2 } },
            { new: true }
        ).lean();
        if (!updated) throw new AppError(409, 'Giá đấu vừa thay đổi bởi người mua khác, vui lòng thử lại');

        await AuctionBid.updateMany({ productId }, { $set: { isWinning: false, status: 'outbid' } });
        await AuctionBid.create({
            productId,
            userId: req.user._id,
            bidAmount,
            maxBid: bidAmount,
            isAutoBid: autoBid,
            bidDate: now,
            isWinning: false,
            status: 'outbid',
        });
        const autoWinnerBid = await AuctionBid.create({
            productId,
            userId: leaderId,
            bidAmount: autoVisible,
            maxBid: leaderMax,
            isAutoBid: true,
            bidDate: new Date(now.getTime() + 10),
            isWinning: true,
            status: 'winning',
        });

        return res.status(201).json({
            success: true,
            outbidImmediately: true,
            message: `Bạn vừa bị vượt giá tự động! Người dẫn đầu đã đặt giá tối đa cao hơn (giá hiện tại: $${autoVisible.toFixed(2)}).`,
            data: { bid: autoWinnerBid, currentBid: updated.currentBid, bidCount: updated.bidCount, outbidImmediately: true },
        });
    }

    // 3b. Giá đặt mới vượt qua giá trần Proxy của người dẫn đầu -> người mới lên dẫn đầu
    const newVisible = Math.min(bidAmount, round2(leaderMax + getBidIncrement(leaderMax)));
    const updated = await Product.findOneAndUpdate(
        { _id: productId, highestBidder: leaderId, currentBid: product.currentBid, status: 'active', auctionEndTime: { $gt: now } },
        { $set: { currentBid: newVisible, maxBidAmount: bidAmount, highestBidder: req.user._id }, $inc: { bidCount: 1 } },
        { new: true }
    ).lean();
    if (!updated) throw new AppError(409, 'Giá đấu vừa thay đổi bởi người mua khác, vui lòng thử lại');

    await AuctionBid.updateMany({ productId }, { $set: { isWinning: false, status: 'outbid' } });
    const newBid = await AuctionBid.create({
        productId,
        userId: req.user._id,
        bidAmount: newVisible,
        maxBid: bidAmount,
        isAutoBid: autoBid,
        bidDate: now,
        isWinning: true,
        status: 'winning',
    });

    await createNotification({
        userId: leaderId,
        type: 'system',
        title: 'Bạn vừa bị vượt giá đấu giá',
        message: `Sản phẩm "${product.title}" đã có người đặt giá cao hơn ($${newVisible.toFixed(2)}).`,
        link: `/products/${productId}`,
    });

    return res.status(201).json({
        success: true,
        message: `Đặt giá thành công! Giá hiện tại là $${newVisible.toFixed(2)} (giá tối đa của bạn: $${bidAmount.toFixed(2)}).`,
        data: { bid: newBid, currentBid: updated.currentBid, bidCount: updated.bidCount, myMaxBid: bidAmount },
    });
};

exports.getMyBids = async (req, res) => {
    const bids = await AuctionBid.find({ userId: req.user._id })
        .populate(
            'productId',
            'title images price currentBid startingPrice buyItNowPrice auctionEndTime highestBidder bidCount status isAuction auctionWinnerOrderId'
        )
        .sort({ bidAmount: -1, bidDate: -1 })
        .lean();

    const seen = new Set();
    const items = [];
    const now = Date.now();
    for (const b of bids) {
        if (!b.productId) continue;
        const pid = String(b.productId._id);
        if (seen.has(pid)) continue;
        seen.add(pid);

        const p = b.productId;
        const ended = p.auctionEndTime ? new Date(p.auctionEndTime).getTime() <= now : false;
        const isLeading = String(p.highestBidder) === String(req.user._id);
        const alreadyPaid = !!p.auctionWinnerOrderId;
        items.push({
            _id: b._id,
            product: p,
            myHighestBid: b.maxBid || b.bidAmount,
            currentBid: p.currentBid ?? p.startingPrice ?? p.price,
            bidDate: b.bidDate,
            isLeading,
            ended,
            alreadyPaid,
            auctionWinnerOrderId: p.auctionWinnerOrderId || null,
            resultStatus: ended ? (isLeading ? 'won' : 'lost') : isLeading ? 'winning' : 'outbid',
        });
    }

    res.json({ success: true, data: { items } });
};
