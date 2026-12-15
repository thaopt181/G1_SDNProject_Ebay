/**
 * ============================================================================
 * THÀNH VIÊN 6 - THẢO | THÔNG BÁO (NOTIFICATION)
 * ----------------------------------------------------------------------------
 * FR45 Xem thông báo            GET   /api/notifications?page=&limit=&unread=true
 * FR46 Đánh dấu đã đọc          PATCH /api/notifications/:id/read
 *      Đánh dấu tất cả đã đọc   PATCH /api/notifications/read-all
 * Thông báo được tạo tự động từ các module (utils/notify.js): đơn hàng, thanh toán, hoàn trả, đánh giá, khuyến mãi.
 * ============================================================================
 */
const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');

// FR45 - Danh sách thông báo (mới nhất trước) + số chưa đọc (hiện trên chuông ở header)
exports.getNotifications = async (req, res) => {
    const { page, limit, skip } = getPagination(req.query, 10, 50);
    const filter = { userId: req.user._id };
    if (req.query.unread === 'true') filter.isRead = false;
    if (['order', 'promotion', 'feedback', 'system'].includes(req.query.type)) filter.type = req.query.type;

    const [items, total, unreadCount] = await Promise.all([
        Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        Notification.countDocuments(filter),
        Notification.countDocuments({ userId: req.user._id, isRead: false }),
    ]);

    res.json({ success: true, data: { items, pagination: buildPaginationMeta(page, limit, total), unreadCount } });
};

// FR46 - Đánh dấu 1 thông báo đã đọc (chỉ thông báo của chính mình)
exports.markAsRead = async (req, res) => {
    const notification = await Notification.findOneAndUpdate(
        { _id: req.params.id, userId: req.user._id },
        { $set: { isRead: true } },
        { new: true }
    ).lean();
    if (!notification) throw new AppError(404, 'Không tìm thấy thông báo');
    res.json({ success: true, data: notification });
};

// FR46 - Đánh dấu tất cả đã đọc
exports.markAllAsRead = async (req, res) => {
    const result = await Notification.updateMany({ userId: req.user._id, isRead: false }, { $set: { isRead: true } });
    res.json({ success: true, message: `Đã đánh dấu ${result.modifiedCount} thông báo là đã đọc` });
};
