/**
 * THÀNH VIÊN 1 - CƯỜNG | NFR04 - Chống CSRF (Cross-Site Request Forgery)
 *
 * Vì sao cần: JWT của mình lưu trong cookie httpOnly (JS không đọc được -> chống XSS lấy token).
 * Nhưng cookie được trình duyệt TỰ ĐỘNG gửi kèm -> một trang web lạ có thể "mượn" cookie để gửi request giả.
 *
 * Cách chống: "Double Submit Cookie"
 *  1. Server phát cookie csrf_token (KHÔNG httpOnly, để frontend đọc được).
 *  2. Mỗi request thay đổi dữ liệu (POST/PUT/PATCH/DELETE), frontend phải copy giá trị đó vào header X-CSRF-Token.
 *  3. Server so sánh header == cookie. Trang web lạ không đọc được cookie của mình -> không tạo được header đúng -> bị chặn 403.
 *
 * Ngoại lệ: request dùng "Authorization: Bearer <token>" (Postman, app mobile) và KHÔNG có cookie đăng nhập
 *  -> không thể bị CSRF (trình duyệt không tự gắn header Authorization) -> cho qua.
 */
const crypto = require('crypto');
const AppError = require('../utils/AppError');

const CSRF_COOKIE = 'csrf_token';
const CSRF_HEADER = 'x-csrf-token';
const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

const cookieOptions = () => ({
    httpOnly: false, // frontend cần đọc được
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    path: '/',
});

// Bước 1: nếu client chưa có csrf_token thì phát mới
const issueCsrfToken = (req, res, next) => {
    let token = req.cookies[CSRF_COOKIE];
    if (!token) {
        token = crypto.randomBytes(24).toString('hex');
        res.cookie(CSRF_COOKIE, token, cookieOptions());
    }
    req.csrfToken = token;
    next();
};

// Bước 3: kiểm tra header == cookie cho các request thay đổi dữ liệu
const verifyCsrfToken = (req, res, next) => {
    if (SAFE_METHODS.includes(req.method)) return next();

    const usesBearerOnly = (req.headers.authorization || '').startsWith('Bearer ') && !req.cookies.access_token;
    if (usesBearerOnly) return next();

    const cookieToken = req.cookies[CSRF_COOKIE];
    const headerToken = req.headers[CSRF_HEADER];

    const valid =
        cookieToken &&
        typeof headerToken === 'string' &&
        cookieToken.length === headerToken.length &&
        crypto.timingSafeEqual(Buffer.from(cookieToken), Buffer.from(headerToken)); // so sánh chống timing attack

    if (!valid) return next(new AppError(403, 'CSRF token không hợp lệ, vui lòng tải lại trang'));
    next();
};

module.exports = { issueCsrfToken, verifyCsrfToken };
