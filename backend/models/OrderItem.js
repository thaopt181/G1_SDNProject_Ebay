/**
 * THÀNH VIÊN 4 - HIẾU | Model OrderItem (FR26)
 *
 * Schema của thầy: orderId, productId, quantity, unitPrice
 * Thêm title, image, sellerId: chụp lại thông tin sản phẩm lúc mua
 * -> seller đổi tên / giá / xoá sản phẩm thì đơn hàng cũ vẫn hiển thị đúng.
 */
const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    title: { type: String, required: true },
    image: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 }, // giá tại thời điểm đặt hàng
});

// TV6: kiểm tra "đã mua sản phẩm này chưa" trước khi cho đánh giá
orderItemSchema.index({ productId: 1, orderId: 1 });

module.exports = mongoose.model('OrderItem', orderItemSchema, 'orderitems');
