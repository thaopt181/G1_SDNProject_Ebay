/**
 * Controller Wishlist - Danh sách theo dõi (Watchlist) của Buyer
 * Tham khảo ý tưởng từ Ebay_Buyer_V2, lưu DB cho user đăng nhập + hỗ trợ đồng bộ từ localStorage.
 */
const mongoose = require('mongoose');
const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const Inventory = require('../models/Inventory');
const AppError = require('../utils/AppError');

const loadUserWishlist = async (userId) => {
    const rows = await Wishlist.find({ userId })
        .sort({ createdAt: -1 })
        .populate({
            path: 'productId',
            match: { status: 'active' },
            select: 'title price images categoryId avgRating numReviews isAuction auctionEndTime startingPrice currentBid buyItNowPrice bidCount',
            populate: { path: 'categoryId', select: 'name' },
        })
        .lean();

    const products = rows.map((r) => r.productId).filter(Boolean);
    const inventories = await Inventory.find({ productId: { $in: products.map((p) => p._id) } })
        .select('productId quantity')
        .lean();
    const stockMap = new Map(inventories.map((i) => [String(i.productId), i.quantity]));

    return products.map((p) => ({
        ...p,
        stock: stockMap.get(String(p._id)) ?? 0,
    }));
};

exports.getWishlist = async (req, res) => {
    const items = await loadUserWishlist(req.user._id);
    res.json({ success: true, data: { items } });
};

exports.addToWishlist = async (req, res) => {
    const { productId } = req.body;
    if (!mongoose.isValidObjectId(productId)) throw new AppError(400, 'ID sản phẩm không hợp lệ');

    const exists = await Product.exists({ _id: productId, status: 'active' });
    if (!exists) throw new AppError(404, 'Không tìm thấy sản phẩm');

    await Wishlist.updateOne(
        { userId: req.user._id, productId },
        { $setOnInsert: { userId: req.user._id, productId } },
        { upsert: true }
    );

    const items = await loadUserWishlist(req.user._id);
    res.status(201).json({ success: true, message: 'Đã thêm vào danh sách theo dõi', data: { items } });
};

exports.removeFromWishlist = async (req, res) => {
    const { productId } = req.params;
    if (!mongoose.isValidObjectId(productId)) throw new AppError(400, 'ID sản phẩm không hợp lệ');

    await Wishlist.deleteOne({ userId: req.user._id, productId });
    const items = await loadUserWishlist(req.user._id);
    res.json({ success: true, message: 'Đã bỏ khỏi danh sách theo dõi', data: { items } });
};

exports.syncWishlist = async (req, res) => {
    const ids = Array.isArray(req.body.productIds) ? req.body.productIds : [];
    const validIds = [...new Set(ids.filter((id) => mongoose.isValidObjectId(id)).map(String))].slice(0, 50);

    if (validIds.length > 0) {
        const activeProducts = await Product.find({ _id: { $in: validIds }, status: 'active' }).select('_id').lean();
        if (activeProducts.length > 0) {
            await Wishlist.bulkWrite(
                activeProducts.map((p) => ({
                    updateOne: {
                        filter: { userId: req.user._id, productId: p._id },
                        update: { $setOnInsert: { userId: req.user._id, productId: p._id } },
                        upsert: true,
                    },
                }))
            );
        }
    }

    const items = await loadUserWishlist(req.user._id);
    res.json({ success: true, data: { items } });
};
