/**
 * Controller Best Offer - Thương lượng giá cho Buyer
 * Hỗ trợ: gửi trả giá, phản hồi tự động theo ngưỡng của người bán (demo 1 role Buyer), chấp nhận giá phản hồi, huỷ đề nghị.
 */
const Offer = require('../models/Offer');
const Product = require('../models/Product');
const Inventory = require('../models/Inventory');
const AppError = require('../utils/AppError');
const { createNotification } = require('../utils/notify');

const round2 = (n) => Math.round(Number(n) * 100) / 100;
const MAX_OFFERS_PER_PRODUCT = 3;
const HOUR = 60 * 60 * 1000;

const expireOffers = async (filter = {}) => {
    await Offer.updateMany(
        { ...filter, status: { $in: ['pending', 'countered'] }, expiresAt: { $lte: new Date() } },
        { $set: { status: 'expired' } }
    );
};

exports.createOffer = async (req, res) => {
    const { productId } = req.body;
    const quantity = req.body.quantity !== undefined ? Number(req.body.quantity) : 1;
    const rawPrice = Number(req.body.offerPrice);
    const message = String(req.body.message || '').trim().slice(0, 300);

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        throw new AppError(400, 'Số lượng phải là số nguyên từ 1 đến 99');
    }
    if (!Number.isFinite(rawPrice) || rawPrice <= 0) {
        throw new AppError(400, 'Mức giá đề xuất không hợp lệ');
    }
    const offerPrice = round2(rawPrice);

    const product = await Product.findOne({ _id: productId, status: 'active' }).select('+autoAcceptPrice +minOfferPrice').lean();
    if (!product) throw new AppError(404, 'Không tìm thấy sản phẩm');
    if (product.isAuction) throw new AppError(400, 'Sản phẩm đấu giá không áp dụng trả giá trực tiếp');
    if (!product.allowBestOffer) throw new AppError(400, 'Sản phẩm này không bật tính năng Best Offer');
    if (String(product.sellerId) === String(req.user._id)) {
        throw new AppError(403, 'Bạn không thể trả giá sản phẩm của chính mình');
    }
    if (offerPrice >= product.price) {
        throw new AppError(400, `Giá đề xuất phải nhỏ hơn giá niêm yết ($${product.price.toFixed(2)})`);
    }

    const inv = await Inventory.findOne({ productId }).select('quantity').lean();
    const stock = inv ? inv.quantity : 0;
    if (stock < quantity) throw new AppError(400, `Kho chỉ còn ${stock} sản phẩm`);

    await expireOffers({ buyerId: req.user._id, productId });
    const existingOffers = await Offer.find({ buyerId: req.user._id, productId }).lean();
    const activeOffer = existingOffers.find((o) => ['pending', 'countered', 'accepted'].includes(o.status));
    if (activeOffer) {
        throw new AppError(409, 'Bạn đang có đề nghị trả giá chưa xử lý xong cho sản phẩm này (vui lòng kiểm tra trong My eBay)');
    }
    if (existingOffers.length >= MAX_OFFERS_PER_PRODUCT) {
        throw new AppError(400, `Bạn đã dùng hết ${MAX_OFFERS_PER_PRODUCT} lượt trả giá cho sản phẩm này`);
    }

    const attemptNumber = existingOffers.length + 1;
    const autoAccept = product.autoAcceptPrice ?? round2(product.price * 0.9);
    const minAccept = product.minOfferPrice ?? round2(product.price * 0.72);

    let status = 'pending';
    let counterPrice = null;
    let sellerReply = '';

    if (offerPrice >= autoAccept) {
        status = 'accepted';
        sellerReply = 'Người bán đã chấp nhận mức giá bạn đề xuất. Bạn có thể thanh toán ngay!';
    } else if (offerPrice < minAccept) {
        status = 'declined';
        sellerReply = 'Mức giá đề xuất chưa đáp ứng điều kiện tự động của người bán.';
    } else {
        status = 'pending';
        sellerReply = 'Đề nghị đã được gửi tới người bán. Người bán có 24 giờ để phản hồi.';
    }

    const offer = await Offer.create({
        productId,
        buyerId: req.user._id,
        sellerId: product.sellerId,
        quantity,
        offerPrice,
        counterPrice,
        message,
        sellerReply,
        status,
        attemptNumber,
    });

    if (status === 'accepted') {
        await createNotification({
            userId: req.user._id,
            type: 'order',
            title: 'Trả giá (Best Offer) được chấp nhận!',
            message: `Đề nghị $${offerPrice.toFixed(2)} cho "${product.title}" đã được chấp nhận.`,
            link: '/my-ebay/offers',
        });
    }

    res.status(201).json({
        success: true,
        message:
            status === 'accepted'
                ? 'Người bán đã chấp nhận mức giá bạn đề xuất!'
                : status === 'pending'
                  ? 'Đề nghị đã được gửi; người bán có 24 giờ để phản hồi'
                  : 'Đề nghị trả giá đã bị hệ thống tự động từ chối',
        data: offer,
    });
};

exports.getMyOffers = async (req, res) => {
    await expireOffers({ buyerId: req.user._id });
    const offers = await Offer.find({ buyerId: req.user._id })
        .populate('productId', 'title price images status')
        .sort({ createdAt: -1 })
        .lean();

    res.json({ success: true, data: { items: offers } });
};

exports.getOfferById = async (req, res) => {
    await expireOffers({ _id: req.params.id });
    const offer = await Offer.findById(req.params.id).populate('productId', 'title price images status').lean();
    if (!offer) throw new AppError(404, 'Không tìm thấy đề nghị trả giá');
    if (String(offer.buyerId) !== String(req.user._id)) throw new AppError(403, 'Bạn không có quyền xem đề nghị này');
    res.json({ success: true, data: offer });
};

exports.acceptCounterOffer = async (req, res) => {
    const offer = await Offer.findById(req.params.id);
    if (!offer) throw new AppError(404, 'Không tìm thấy đề nghị trả giá');
    if (String(offer.buyerId) !== String(req.user._id)) throw new AppError(403, 'Bạn không có quyền thao tác');
    if (offer.status !== 'countered' || !offer.counterPrice) {
        throw new AppError(400, 'Đề nghị này không ở trạng thái chờ chấp nhận giá phản hồi');
    }
    if (offer.expiresAt <= new Date()) {
        offer.status = 'expired';
        await offer.save();
        throw new AppError(400, 'Giá đề nghị của người bán đã hết hạn');
    }

    offer.offerPrice = offer.counterPrice;
    offer.status = 'accepted';
    offer.sellerReply = 'Bạn đã đồng ý mức giá người bán đề nghị. Sẵn sàng thanh toán!';
    await offer.save();

    res.json({ success: true, message: 'Đã đồng ý mức giá đề nghị! Bạn có thể thanh toán ngay.', data: offer });
};

exports.counterOffer = async (req, res) => {
    const rawPrice = Number(req.body.offerPrice);
    if (!Number.isFinite(rawPrice) || rawPrice <= 0) throw new AppError(400, 'Mức giá đề nghị không hợp lệ');

    const offer = await Offer.findById(req.params.id).populate('productId', 'price status');
    if (!offer) throw new AppError(404, 'Không tìm thấy đề nghị trả giá');
    if (String(offer.buyerId) !== String(req.user._id)) throw new AppError(403, 'Bạn không có quyền thao tác');
    if (offer.status !== 'countered') throw new AppError(400, 'Chỉ có thể đề nghị lại khi người bán vừa gửi counteroffer');
    if (offer.expiresAt <= new Date()) {
        offer.status = 'expired';
        await offer.save();
        throw new AppError(400, 'Counteroffer đã hết hạn');
    }
    if (offer.attemptNumber >= MAX_OFFERS_PER_PRODUCT) throw new AppError(400, `Bạn đã dùng hết ${MAX_OFFERS_PER_PRODUCT} lượt đề nghị`);

    const price = round2(rawPrice);
    if (price >= offer.productId.price) throw new AppError(400, 'Giá đề nghị phải thấp hơn giá Mua ngay');
    if (price <= offer.offerPrice) throw new AppError(400, 'Giá đề nghị mới phải cao hơn đề nghị trước của bạn');

    offer.offerPrice = price;
    offer.counterPrice = null;
    offer.status = 'pending';
    offer.attemptNumber += 1;
    offer.expiresAt = new Date(Date.now() + 24 * HOUR);
    offer.sellerReply = 'Bạn đã gửi đề nghị mới. Người bán có 24 giờ để phản hồi.';
    await offer.save();
    res.json({ success: true, message: 'Đã gửi đề nghị mới tới người bán', data: offer });
};

exports.declineCounterOffer = async (req, res) => {
    const offer = await Offer.findById(req.params.id);
    if (!offer) throw new AppError(404, 'Không tìm thấy đề nghị trả giá');
    if (String(offer.buyerId) !== String(req.user._id)) throw new AppError(403, 'Bạn không có quyền thao tác');
    if (offer.status !== 'countered') throw new AppError(400, 'Đề nghị này không còn ở trạng thái chờ phản hồi');
    offer.status = 'declined';
    offer.sellerReply = 'Bạn đã từ chối mức giá người bán đề nghị.';
    await offer.save();
    res.json({ success: true, message: 'Đã từ chối counteroffer', data: offer });
};

exports.cancelOffer = async (req, res) => {
    const offer = await Offer.findById(req.params.id);
    if (!offer) throw new AppError(404, 'Không tìm thấy đề nghị trả giá');
    if (String(offer.buyerId) !== String(req.user._id)) throw new AppError(403, 'Bạn không có quyền thao tác');
    if (offer.status !== 'pending') {
        throw new AppError(400, 'Chỉ có thể rút đề nghị đang chờ người bán phản hồi');
    }
    if (Date.now() - offer.createdAt.getTime() > HOUR) {
        throw new AppError(400, 'Đề nghị chỉ có thể rút trong vòng 1 giờ sau khi gửi');
    }

    offer.status = 'cancelled';
    await offer.save();
    res.json({ success: true, message: 'Đã huỷ đề nghị trả giá', data: offer });
};
