/**
 * PHẦN CHUNG - Bảo mật / NFR07
 * Giới hạn số request trong một khoảng thời gian (rate limiting) để chống spam, brute-force mật khẩu.
 *  - apiLimiter : áp cho toàn bộ /api
 *  - authLimiter: chặt hơn cho đăng ký / đăng nhập (chống dò mật khẩu) - dùng ở routes/authRoutes.js
 */
const rateLimit = require('express-rate-limit');

const message = (text) => ({ success: false, message: text });

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: Number(process.env.RATE_LIMIT_MAX) || 1000,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: message('Bạn gửi quá nhiều yêu cầu, vui lòng thử lại sau'),
});

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: Number(process.env.AUTH_RATE_LIMIT_MAX) || 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: message('Thử đăng nhập/đăng ký quá nhiều lần, vui lòng đợi 15 phút'),
});

module.exports = { apiLimiter, authLimiter };
