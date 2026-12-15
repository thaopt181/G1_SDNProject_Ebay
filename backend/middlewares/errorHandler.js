/**
 * PHẦN CHUNG - NFR09 (Phân biệt lỗi Client 4xx / Server 5xx) + NFR08 (Log chi tiết)
 *
 * Mọi lỗi trong app đều chảy về đây (qua next(err) / asyncHandler).
 * Response lỗi luôn có dạng: { success: false, message, errors?, requestId }
 */
const multer = require('multer');
const logger = require('../utils/logger');

// 404 cho route không tồn tại
const notFound = (req, res) => {
    res.status(404).json({
        success: false,
        message: `Không tìm thấy API: ${req.method} ${req.originalUrl}`,
        requestId: req.id,
    });
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || 'Lỗi máy chủ';
    let errors = err.details;

    // ---- Chuyển các lỗi thường gặp của thư viện thành lỗi 4xx dễ hiểu ----
    if (err.name === 'ValidationError') {
        // Mongoose validate thất bại (thiếu field required, sai enum, min/max...)
        statusCode = 400;
        message = 'Dữ liệu không hợp lệ';
        errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    } else if (err.name === 'CastError') {
        // Truyền id sai định dạng ObjectId
        statusCode = 400;
        message = `Giá trị không hợp lệ cho trường ${err.path}`;
    } else if (err.code === 11000) {
        // Trùng unique index (email, username, mã coupon...)
        statusCode = 409;
        const field = Object.keys(err.keyValue || {})[0];
        message = field ? `${field} đã tồn tại` : 'Dữ liệu bị trùng';
    } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
        statusCode = 401;
        message = 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn';
    } else if (err instanceof multer.MulterError) {
        statusCode = 400;
        message = err.code === 'LIMIT_FILE_SIZE' ? 'File quá lớn (tối đa 2MB)' : err.message;
    } else if (err.type === 'entity.parse.failed') {
        statusCode = 400;
        message = 'Body JSON không đúng định dạng';
    }

    const logMeta = {
        requestId: req.id,
        method: req.method,
        url: req.originalUrl,
        statusCode,
        userId: req.user ? String(req.user._id) : undefined,
    };

    if (statusCode >= 500) {
        // Lỗi phía SERVER: log đầy đủ stack để debug, KHÔNG trả chi tiết nội bộ cho client
        logger.error(err.message, { ...logMeta, stack: err.stack });
        message = 'Lỗi máy chủ, vui lòng thử lại sau';
        errors = undefined;
    } else {
        // Lỗi phía CLIENT: chỉ log mức warn
        logger.warn(message, logMeta);
    }

    res.status(statusCode).json({ success: false, message, errors, requestId: req.id });
};

module.exports = { notFound, errorHandler };
