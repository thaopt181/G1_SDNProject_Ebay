/**
 * ============================================================================
 * THÀNH VIÊN 4 - HIẾU | THANH TOÁN (PAYMENT) - COD & PAYPAL GIẢ LẬP
 * ----------------------------------------------------------------------------
 * FR28 Thanh toán COD            POST /api/payments/cod                  { orderId }
 * FR29 Thanh toán PayPal (giả lập):
 *      B1. Tạo giao dịch          POST /api/payments/paypal               { orderId }  -> trả approvalUrl
 *      B2. Người dùng mở trang PayPal giả lập (frontend /paypal/checkout/:paymentId), bấm Thanh toán / Huỷ
 *      B3. Xác nhận kết quả       POST /api/payments/paypal/:id/confirm   { action: 'approve' | 'cancel', payerEmail? }
 *      Xem 1 giao dịch            GET  /api/payments/:id
 *
 * Mô phỏng đúng luồng PayPal thật (create order -> redirect approve -> capture) nhưng không gọi PayPal,
 * khi cần tích hợp thật chỉ cần thay phần B1/B3 bằng PayPal SDK.
 *
 * Trạng thái:
 *  Payment.status : pending -> completed | failed
 *  Order.paymentStatus: unpaid -> paid (PayPal approve) | failed (PayPal huỷ, có thể thanh toán lại)
 *  COD: Payment pending, Order unpaid -> thu tiền khi giao (seller/shipper cập nhật - ngoài phạm vi Buyer)
 * ============================================================================
 */
const crypto = require('crypto');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');
const { createNotification } = require('../utils/notify');

const orderCode = (id) => String(id).slice(-8).toUpperCase();

// Lấy đơn của chính user + kiểm tra đúng phương thức thanh toán và còn thanh toán được
const getPayableOrder = async (orderId, userId, method) => {
    const order = await Order.findById(orderId);
    if (!order) throw new AppError(404, 'Không tìm thấy đơn hàng');
    if (String(order.buyerId) !== String(userId)) throw new AppError(403, 'Bạn không có quyền thanh toán đơn hàng này');
    if (order.paymentMethod !== method) throw new AppError(400, `Đơn hàng này chọn phương thức ${order.paymentMethod}`);
    if (order.status === 'cancelled') throw new AppError(400, 'Đơn hàng đã bị huỷ');
    if (order.paymentStatus === 'paid') throw new AppError(409, 'Đơn hàng đã được thanh toán');
    return order;
};

/**
 * FR28 - Xác nhận thanh toán khi nhận hàng (COD)
 * Gọi lại nhiều lần vẫn chỉ có 1 Payment (idempotent) -> tránh tạo trùng khi người dùng bấm 2 lần.
 */
exports.payCOD = async (req, res) => {
    const order = await getPayableOrder(req.body.orderId, req.user._id, 'COD');

    let payment = await Payment.findOne({ orderId: order._id, method: 'COD' });
    if (!payment) {
        payment = await Payment.create({
            orderId: order._id,
            userId: req.user._id,
            amount: order.totalPrice,
            method: 'COD',
            status: 'pending', // tiền sẽ thu khi giao hàng
        });
        logger.info('COD payment created', { paymentId: String(payment._id), orderId: String(order._id), requestId: req.id });
    }

    res.status(201).json({
        success: true,
        message: 'Đã xác nhận thanh toán khi nhận hàng (COD)',
        data: { payment, order: { _id: order._id, orderCode: orderCode(order._id), status: order.status, paymentStatus: order.paymentStatus } },
    });
};

/**
 * FR29 - B1: tạo giao dịch PayPal giả lập, trả về link trang xác nhận
 * Đã có giao dịch pending -> dùng lại (không tạo trùng).
 */
exports.createPaypalPayment = async (req, res) => {
    const order = await getPayableOrder(req.body.orderId, req.user._id, 'PAYPAL');

    let payment = await Payment.findOne({ orderId: order._id, method: 'PAYPAL', status: 'pending' });
    if (!payment) {
        payment = await Payment.create({
            orderId: order._id,
            userId: req.user._id,
            amount: order.totalPrice,
            method: 'PAYPAL',
            status: 'pending',
        });
        logger.info('PayPal payment created', { paymentId: String(payment._id), orderId: String(order._id), requestId: req.id });
    }

    res.status(201).json({
        success: true,
        message: 'Đã tạo giao dịch PayPal, vui lòng xác nhận thanh toán',
        data: { payment, approvalUrl: `/paypal/checkout/${payment._id}` },
    });
};

/**
 * FR29 - B3: người dùng bấm "Thanh toán" (approve) hoặc "Huỷ" (cancel) trên trang PayPal giả lập
 * Dùng updateOne có điều kiện status: 'pending' -> 1 giao dịch chỉ xác nhận được 1 lần (chống bấm 2 lần / gửi lại request).
 */
exports.confirmPaypalPayment = async (req, res) => {
    const action = req.body.action;
    if (!['approve', 'cancel'].includes(action)) throw new AppError(400, 'action phải là approve hoặc cancel');

    const payment = await Payment.findById(req.params.id);
    if (!payment || payment.method !== 'PAYPAL') throw new AppError(404, 'Không tìm thấy giao dịch PayPal');
    if (String(payment.userId) !== String(req.user._id)) throw new AppError(403, 'Bạn không có quyền với giao dịch này');
    if (payment.status !== 'pending') throw new AppError(409, 'Giao dịch đã được xử lý trước đó');

    const order = await Order.findById(payment.orderId);
    if (!order || order.status === 'cancelled') throw new AppError(400, 'Đơn hàng không còn hiệu lực');

    if (action === 'approve') {
        // Giả lập PayPal trả về mã giao dịch (transaction / capture id)
        const transactionId = `PAYPAL-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
        const payerEmail = String(req.body.payerEmail || req.user.email).trim().slice(0, 100);
        const result = await Payment.updateOne(
            { _id: payment._id, status: 'pending' },
            { $set: { status: 'completed', transactionId, payerEmail, paidAt: new Date() } }
        );
        if (result.modifiedCount === 0) throw new AppError(409, 'Giao dịch đã được xử lý trước đó');

        order.paymentStatus = 'paid';
        await order.save();

        logger.info('PayPal payment completed', { paymentId: String(payment._id), orderId: String(order._id), transactionId, requestId: req.id });
        await createNotification({
            userId: req.user._id,
            type: 'order',
            title: `Thanh toán thành công đơn #${orderCode(order._id)}`,
            message: `Đã thanh toán $${payment.amount} qua PayPal. Mã giao dịch: ${transactionId}.`,
            link: `/orders/${order._id}`,
        });
    } else {
        const result = await Payment.updateOne({ _id: payment._id, status: 'pending' }, { $set: { status: 'failed' } });
        if (result.modifiedCount === 0) throw new AppError(409, 'Giao dịch đã được xử lý trước đó');

        order.paymentStatus = 'failed';
        await order.save();

        logger.warn('PayPal payment cancelled by user', { paymentId: String(payment._id), orderId: String(order._id), requestId: req.id });
        await createNotification({
            userId: req.user._id,
            type: 'order',
            title: `Thanh toán PayPal chưa hoàn tất #${orderCode(order._id)}`,
            message: 'Bạn đã huỷ thanh toán. Có thể vào chi tiết đơn hàng để thanh toán lại.',
            link: `/order-success/${order._id}`,
        });
    }

    const updated = await Payment.findById(payment._id).lean();
    res.json({
        success: true,
        message: action === 'approve' ? 'Thanh toán PayPal thành công' : 'Đã huỷ thanh toán PayPal',
        data: { payment: updated, order: { _id: order._id, orderCode: orderCode(order._id), paymentStatus: order.paymentStatus, status: order.status } },
    });
};

// Xem 1 giao dịch (chỉ chủ giao dịch)
exports.getPaymentById = async (req, res) => {
    const payment = await Payment.findById(req.params.id).populate('orderId', 'totalPrice status paymentStatus paymentMethod createdAt').lean();
    if (!payment) throw new AppError(404, 'Không tìm thấy giao dịch');
    if (String(payment.userId) !== String(req.user._id)) throw new AppError(403, 'Bạn không có quyền xem giao dịch này');
    res.json({ success: true, data: payment });
};
