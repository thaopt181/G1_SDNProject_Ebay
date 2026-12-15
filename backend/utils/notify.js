/**
 * THÀNH VIÊN 6 - THẢO | FR45 - Tạo thông báo cho user
 *
 * Được gọi từ các module khác:
 *  - TV4: đặt hàng thành công, thanh toán thành công/thất bại
 *  - TV5: gửi yêu cầu hoàn trả
 *  - TV6: cảm ơn sau khi đánh giá
 * Lỗi khi tạo thông báo KHÔNG được làm hỏng nghiệp vụ chính (vd: đặt hàng vẫn thành công) -> chỉ ghi log.
 */
const Notification = require('../models/Notification');
const logger = require('./logger');

const createNotification = async ({ userId, type = 'system', title, message = '', link = '' }) => {
    try {
        await Notification.create({ userId, type, title, message, link });
    } catch (error) {
        logger.error('Create notification failed', { userId: String(userId), title, error: error.message });
    }
};

module.exports = { createNotification };
