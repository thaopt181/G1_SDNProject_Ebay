/**
 * ============================================================================
 * THÀNH VIÊN 5 - BÌNH | YÊU CẦU HOÀN TRẢ (RETURN REQUEST)
 * ----------------------------------------------------------------------------
 * FR35 Gửi yêu cầu hoàn trả      POST /api/returns          { orderId, reason, description }
 * FR36 Xem trạng thái hoàn trả   GET  /api/returns?orderId=&status=
 *                                GET  /api/returns/:id
 * FR37 Kiểm tra quyền sở hữu     chỉ chủ đơn mới gửi / xem được yêu cầu hoàn trả
 *
 * Điều kiện hoàn trả (kiểm tra theo trạng thái đơn):
 *  - Đơn phải ở trạng thái "completed" (đã nhận hàng)
 *  - Trong vòng 30 ngày kể từ khi hoàn thành
 *  - Chưa có yêu cầu nào đang xử lý / đã chấp nhận cho đơn này (bị từ chối thì được gửi lại)
 * ============================================================================
 */
const mongoose = require('mongoose');
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const ReturnRequest = require('../models/ReturnRequest');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');
const { createNotification } = require('../utils/notify');

const RETURN_WINDOW_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const orderCode = (id) => String(id).slice(-8).toUpperCase();

// Lấy đơn + kiểm tra quyền sở hữu (FR37): không có -> 404, của người khác -> 403
const getOwnOrder = async (orderId, userId) => {
    if (!mongoose.isValidObjectId(orderId)) throw new AppError(400, 'orderId không hợp lệ');
    const order = await Order.findById(orderId).lean();
    if (!order) throw new AppError(404, 'Không tìm thấy đơn hàng');
    if (String(order.buyerId) !== String(userId)) throw new AppError(403, 'Bạn không có quyền với đơn hàng này');
    return order;
};

// FR35 - Gửi yêu cầu hoàn trả
exports.createReturn = async (req, res) => {
    const { orderId, reason } = req.body;
    const description = String(req.body.description || '').trim();

    if (!ReturnRequest.RETURN_REASONS.includes(reason)) throw new AppError(400, 'Vui lòng chọn lý do hoàn trả hợp lệ');
    if (reason === 'other' && !description) throw new AppError(400, 'Vui lòng mô tả lý do hoàn trả');
    if (description.length > 1000) throw new AppError(400, 'Mô tả tối đa 1000 ký tự');

    const order = await getOwnOrder(orderId, req.user._id);

    // Kiểm tra điều kiện theo trạng thái đơn
    if (order.status !== 'completed') {
        throw new AppError(400, 'Chỉ có thể yêu cầu hoàn trả đơn hàng đã hoàn thành (đã nhận hàng)');
    }
    const completedAt = order.completedAt || order.updatedAt;
    if (Date.now() - new Date(completedAt).getTime() > RETURN_WINDOW_DAYS * DAY_MS) {
        throw new AppError(400, `Đã quá thời hạn hoàn trả ${RETURN_WINDOW_DAYS} ngày kể từ khi nhận hàng`);
    }
    const active = await ReturnRequest.exists({ orderId: order._id, status: { $in: ['pending', 'approved', 'completed'] } });
    if (active) throw new AppError(409, 'Đơn hàng này đã có yêu cầu hoàn trả');

    const request = await ReturnRequest.create({ orderId: order._id, userId: req.user._id, reason, description });

    logger.info('Return request created', { returnId: String(request._id), orderId: String(order._id), requestId: req.id });
    await createNotification({
        userId: req.user._id,
        type: 'order',
        title: `Đã gửi yêu cầu hoàn trả đơn #${orderCode(order._id)}`,
        message: 'Yêu cầu của bạn đang chờ người bán xử lý.',
        link: `/returns/${request._id}`,
    });

    res.status(201).json({ success: true, message: 'Đã gửi yêu cầu hoàn trả', data: request });
};

// FR36 - Danh sách yêu cầu hoàn trả của user (lọc theo đơn / trạng thái)
exports.getMyReturns = async (req, res) => {
    const filter = { userId: req.user._id };
    if (req.query.orderId) {
        if (!mongoose.isValidObjectId(req.query.orderId)) throw new AppError(400, 'orderId không hợp lệ');
        filter.orderId = req.query.orderId;
    }
    if (req.query.status) {
        if (!ReturnRequest.RETURN_STATUS.includes(req.query.status)) throw new AppError(400, 'Trạng thái không hợp lệ');
        filter.status = req.query.status;
    }

    const requests = await ReturnRequest.find(filter)
        .populate('orderId', 'totalPrice status orderDate completedAt')
        .sort({ createdAt: -1 })
        .lean();

    res.json({
        success: true,
        data: {
            items: requests.map((r) => ({ ...r, orderCode: r.orderId ? orderCode(r.orderId._id) : null })),
            returnWindowDays: RETURN_WINDOW_DAYS,
        },
    });
};

// FR36 - Chi tiết 1 yêu cầu hoàn trả (kèm sản phẩm của đơn)
exports.getReturnById = async (req, res) => {
    const request = await ReturnRequest.findById(req.params.id).populate('orderId').lean();
    if (!request) throw new AppError(404, 'Không tìm thấy yêu cầu hoàn trả');
    if (String(request.userId) !== String(req.user._id)) throw new AppError(403, 'Bạn không có quyền xem yêu cầu này');

    const items = request.orderId ? await OrderItem.find({ orderId: request.orderId._id }).lean() : [];
    res.json({
        success: true,
        data: { ...request, orderCode: request.orderId ? orderCode(request.orderId._id) : null, items },
    });
};
