/**
 * THÀNH VIÊN 6 - THẢO | Model Review (FR38 - FR41)
 * Schema của thầy: productId, reviewerId, rating, comment, createdAt
 *
 * Mỗi người chỉ được đánh giá 1 lần cho 1 sản phẩm -> unique index (productId, reviewerId).
 */
const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
    {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        reviewerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' }, // đơn hàng chứng minh đã mua
        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5,
            validate: { validator: Number.isInteger, message: 'Số sao phải là số nguyên 1-5' },
        },
        comment: { type: String, trim: true, maxlength: 1000, default: '' },
    },
    { timestamps: true }
);

reviewSchema.index({ productId: 1, reviewerId: 1 }, { unique: true });
reviewSchema.index({ productId: 1, createdAt: -1 }); // FR41: hiển thị đánh giá mới nhất của sản phẩm

module.exports = mongoose.model('Review', reviewSchema, 'reviews');
