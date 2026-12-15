/**
 * THÀNH VIÊN 6 - THẢO | Model Notification (FR45, FR46)
 *
 * type: order (đơn hàng) | promotion (khuyến mãi) | feedback (phản hồi) | system
 * link: đường dẫn frontend để bấm vào thông báo là mở đúng trang (vd: /orders/<id>)
 */
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        type: { type: String, enum: ['order', 'promotion', 'feedback', 'system'], default: 'system' },
        title: { type: String, required: true, maxlength: 200 },
        message: { type: String, default: '', maxlength: 1000 },
        link: { type: String, default: '' },
        isRead: { type: Boolean, default: false },
    },
    { timestamps: true }
);

notificationSchema.index({ userId: 1, createdAt: -1 }); // danh sách mới nhất
notificationSchema.index({ userId: 1, isRead: 1 }); // đếm chưa đọc

module.exports = mongoose.model('Notification', notificationSchema, 'notifications');
