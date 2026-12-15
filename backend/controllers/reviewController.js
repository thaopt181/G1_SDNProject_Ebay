/**
 * ============================================================================
 * THÀNH VIÊN 6 - THẢO | ĐÁNH GIÁ SẢN PHẨM (REVIEW)
 * ----------------------------------------------------------------------------
 * FR41 (+ FR15 của TV2) Hiển thị đánh giá   GET    /api/products/:id/reviews?page=&limit=
 * FR38, FR39, FR40 Gửi đánh giá             POST   /api/reviews        { productId, rating (1-5), comment }
 *                  Sửa đánh giá của mình    PUT    /api/reviews/:id    { rating?, comment? }
 *                  Xoá đánh giá của mình    DELETE /api/reviews/:id
 *
 * Quy tắc:
 *  - Chỉ người ĐÃ MUA và ĐÃ NHẬN HÀNG (đơn completed có chứa sản phẩm) mới được đánh giá
 *  - Mỗi người 1 đánh giá / sản phẩm (unique index + kiểm tra 409)
 *  - Chỉ sửa / xoá được đánh giá của chính mình
 *  - Sau mỗi lần thêm / sửa / xoá -> tính lại điểm trung bình (avgRating, numReviews) lưu vào Product
 * ============================================================================
 */
const mongoose = require('mongoose');
const Review = require('../models/Review');
const Product = require('../models/Product');
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const AppError = require('../utils/AppError');
const { round2 } = require('../utils/money');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { createNotification } = require('../utils/notify');

// FR39 - kiểm tra số sao 1-5 (số nguyên) và độ dài bình luận
const validateReviewInput = ({ rating, comment }, partial = false) => {
    const data = {};
    if (!partial || rating !== undefined) {
        const r = Number(rating);
        if (!Number.isInteger(r) || r < 1 || r > 5) throw new AppError(400, 'Số sao phải là số nguyên từ 1 đến 5');
        data.rating = r;
    }
    if (comment !== undefined) {
        const c = String(comment).trim();
        if (c.length > 1000) throw new AppError(400, 'Bình luận tối đa 1000 ký tự');
        data.comment = c;
    }
    return data;
};

// Tính lại điểm trung bình + số lượt đánh giá của sản phẩm
const recalcProductRating = async (productId) => {
    const [stats] = await Review.aggregate([
        { $match: { productId: new mongoose.Types.ObjectId(String(productId)) } },
        { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    await Product.updateOne({ _id: productId }, { avgRating: stats ? round2(stats.avg) : 0, numReviews: stats ? stats.count : 0 });
};

// Lấy đánh giá + kiểm tra là của chính mình
const getOwnReview = async (id, userId) => {
    const review = await Review.findById(id);
    if (!review) throw new AppError(404, 'Không tìm thấy đánh giá');
    if (String(review.reviewerId) !== String(userId)) throw new AppError(403, 'Bạn chỉ có thể sửa / xoá đánh giá của mình');
    return review;
};

/**
 * FR41 - Danh sách đánh giá của 1 sản phẩm + thống kê (điểm TB, số lượt, phân bố 1-5 sao)
 * Route công khai. Nếu người xem đã đăng nhập (optionalAuth) -> trả thêm myReview để hiện nút Sửa/Xoá.
 */
exports.getProductReviews = async (req, res) => {
    const productId = req.params.id;
    if (!(await Product.exists({ _id: productId }))) throw new AppError(404, 'Không tìm thấy sản phẩm');

    const { page, limit, skip } = getPagination(req.query, 5, 50);
    const productObjectId = new mongoose.Types.ObjectId(String(productId));

    const [items, total, distribution, myReview] = await Promise.all([
        Review.find({ productId }).populate('reviewerId', 'username avatarURL').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        Review.countDocuments({ productId }),
        Review.aggregate([{ $match: { productId: productObjectId } }, { $group: { _id: '$rating', count: { $sum: 1 } } }]),
        req.user ? Review.findOne({ productId, reviewerId: req.user._id }).lean() : null,
    ]);

    const dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let sum = 0;
    distribution.forEach((d) => {
        dist[d._id] = d.count;
        sum += d._id * d.count;
    });

    res.json({
        success: true,
        data: {
            items,
            pagination: buildPaginationMeta(page, limit, total),
            summary: { average: total ? round2(sum / total) : 0, total, distribution: dist },
            myReview,
        },
    });
};

// FR38 - FR40 - Gửi đánh giá (chỉ khi đã mua + đã nhận hàng)
exports.createReview = async (req, res) => {
    const { productId } = req.body;
    if (!mongoose.isValidObjectId(productId)) throw new AppError(400, 'productId không hợp lệ');
    const data = validateReviewInput(req.body);

    if (!(await Product.exists({ _id: productId }))) throw new AppError(404, 'Không tìm thấy sản phẩm');

    // Kiểm tra đã mua: có đơn "completed" của user chứa sản phẩm này
    const completedOrderIds = await Order.find({ buyerId: req.user._id, status: 'completed' }).distinct('_id');
    const purchased = await OrderItem.findOne({ orderId: { $in: completedOrderIds }, productId }).select('orderId').lean();
    if (!purchased) throw new AppError(403, 'Bạn chỉ có thể đánh giá sản phẩm đã mua và đã nhận hàng');

    if (await Review.exists({ productId, reviewerId: req.user._id })) {
        throw new AppError(409, 'Bạn đã đánh giá sản phẩm này, hãy sửa đánh giá cũ');
    }

    const review = await Review.create({ ...data, productId, reviewerId: req.user._id, orderId: purchased.orderId });
    await recalcProductRating(productId);

    await createNotification({
        userId: req.user._id,
        type: 'feedback',
        title: 'Cảm ơn bạn đã đánh giá sản phẩm!',
        message: `Bạn đã chấm ${review.rating} sao. Đánh giá của bạn giúp người mua khác lựa chọn tốt hơn.`,
        link: `/products/${productId}`,
    });

    res.status(201).json({ success: true, message: 'Đã gửi đánh giá', data: review });
};

// Sửa đánh giá của mình
exports.updateReview = async (req, res) => {
    const review = await getOwnReview(req.params.id, req.user._id);
    Object.assign(review, validateReviewInput(req.body, true));
    await review.save();
    await recalcProductRating(review.productId);
    res.json({ success: true, message: 'Đã cập nhật đánh giá', data: review });
};

// Xoá đánh giá của mình
exports.deleteReview = async (req, res) => {
    const review = await getOwnReview(req.params.id, req.user._id);
    await review.deleteOne();
    await recalcProductRating(review.productId);
    res.json({ success: true, message: 'Đã xoá đánh giá' });
};
