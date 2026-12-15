/**
 * THÀNH VIÊN 4 - HIẾU | Model Order (FR25, FR26, FR30, FR31)
 * (TV5 - Bình dùng lại model này cho lịch sử đơn hàng / hoàn trả)
 *
 * Schema của thầy: buyerId, addressId, orderDate, totalPrice, status
 * Thêm:
 *  - shippingAddress : chụp lại (snapshot) địa chỉ lúc đặt -> user sửa/xoá địa chỉ sau này thì đơn cũ vẫn đúng
 *  - subtotal, shippingFee, discount: FR30 tách rõ các khoản để hiển thị
 *  - couponId, couponCode: FR42 (phối hợp TV6)
 *  - paymentMethod, paymentStatus: FR27 - FR29
 *  - completedAt: TV5 dùng để kiểm tra thời hạn hoàn trả
 *
 * Trạng thái đơn (FR34): pending (chờ xác nhận) -> shipping (đang giao) -> completed (hoàn thành) | cancelled (đã huỷ)
 * Chi tiết sản phẩm trong đơn nằm ở model OrderItem (đúng schema của thầy).
 */
const mongoose = require('mongoose');

const ORDER_STATUS = ['pending', 'shipping', 'completed', 'cancelled'];
const PAYMENT_METHODS = ['COD', 'PAYPAL'];
const PAYMENT_STATUS = ['unpaid', 'paid', 'failed', 'refunded'];

const shippingAddressSchema = new mongoose.Schema(
    {
        fullName: String,
        phone: String,
        street: String,
        city: String,
        state: String,
        country: String,
    },
    { _id: false }
);

const orderSchema = new mongoose.Schema(
    {
        buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        addressId: { type: mongoose.Schema.Types.ObjectId, ref: 'Address' },
        shippingAddress: { type: shippingAddressSchema, required: true },
        orderDate: { type: Date, default: Date.now },

        subtotal: { type: Number, required: true, min: 0 }, // tổng tiền hàng
        shippingFee: { type: Number, required: true, min: 0 }, // phí giao hàng
        discount: { type: Number, default: 0, min: 0 }, // số tiền giảm từ coupon
        totalPrice: { type: Number, required: true, min: 0 }, // = subtotal - discount + shippingFee

        couponId: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon', default: null },
        couponCode: { type: String, default: null },

        paymentMethod: { type: String, enum: PAYMENT_METHODS, required: true },
        paymentStatus: { type: String, enum: PAYMENT_STATUS, default: 'unpaid' },

        status: { type: String, enum: ORDER_STATUS, default: 'pending' },
        note: { type: String, maxlength: 500, default: '' },
        completedAt: { type: Date },
        cancelledAt: { type: Date },
    },
    { timestamps: true }
);

// TV5: lấy lịch sử đơn theo user (mới nhất trước), lọc theo trạng thái
orderSchema.index({ buyerId: 1, createdAt: -1 });
orderSchema.index({ buyerId: 1, status: 1 });
// TV6: đếm số lần user đã dùng 1 coupon
orderSchema.index({ buyerId: 1, couponId: 1 });

const Order = mongoose.model('Order', orderSchema, 'orders');
Order.ORDER_STATUS = ORDER_STATUS;
Order.PAYMENT_METHODS = PAYMENT_METHODS;

module.exports = Order;
