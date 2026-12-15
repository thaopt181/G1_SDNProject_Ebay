/**
 * THÀNH VIÊN 4 - HIẾU | Model Payment (FR27 - FR29)
 *
 * Schema của thầy: orderId, userId, amount, method, status, paidAt
 * Thêm transactionId (mã giao dịch PayPal giả lập), payerEmail.
 *
 * status:
 *  - pending   : COD (chờ thu tiền khi giao) / PayPal (chờ người dùng bấm Approve)
 *  - completed : đã thanh toán
 *  - failed    : người dùng huỷ / thanh toán lỗi (có thể thanh toán lại -> tạo Payment mới)
 */
const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
    {
        orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        amount: { type: Number, required: true, min: 0 },
        method: { type: String, enum: ['COD', 'PAYPAL'], required: true },
        status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
        transactionId: { type: String, default: null },
        payerEmail: { type: String, default: null },
        paidAt: { type: Date },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema, 'payments');
