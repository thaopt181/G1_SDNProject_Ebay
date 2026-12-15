/**
 * THÀNH VIÊN 3 - HOÀNG MINH | Model Cart (FR16 - FR20)
 *
 * Mỗi user có đúng 1 giỏ hàng (userId unique).
 * items lưu productId + quantity. KHÔNG lưu giá: giá luôn lấy giá hiện tại của Product khi xem giỏ / đặt hàng,
 * tránh trường hợp seller đổi giá mà giỏ hàng vẫn giữ giá cũ.
 * Mỗi item có _id riêng -> dùng làm :itemId trong API PUT/DELETE /api/cart/:itemId
 */
const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1, max: 99 },
    addedAt: { type: Date, default: Date.now },
});

const cartSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
        items: { type: [cartItemSchema], default: [] },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Cart', cartSchema, 'carts');
