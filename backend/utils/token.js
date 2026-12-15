/**
 * THÀNH VIÊN 1 - CƯỜNG | FR07, NFR02 - Tạo JWT + ghi/xoá cookie đăng nhập
 *
 * Payload JWT: { id: userId, v: tokenVersion }
 *  - v (tokenVersion) dùng cho đăng xuất: logout -> tăng tokenVersion trong DB -> token cũ có v cũ -> bị từ chối.
 * JWT được gửi về trình duyệt trong cookie httpOnly 'access_token' (JS không đọc được -> chống XSS đánh cắp).
 */
const jwt = require('jsonwebtoken');

const AUTH_COOKIE = 'access_token';

const signToken = (user) =>
    jwt.sign({ id: String(user._id), v: user.tokenVersion || 0 }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '1d',
    });

const cookieOptions = () => ({
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true', // bật khi chạy HTTPS (NFR04)
    maxAge: 24 * 60 * 60 * 1000, // 1 ngày, khớp JWT_EXPIRES_IN mặc định
    path: '/',
});

const setAuthCookie = (res, token) => res.cookie(AUTH_COOKIE, token, cookieOptions());

const clearAuthCookie = (res) => {
    const { maxAge, ...options } = cookieOptions(); // clearCookie không cần maxAge
    res.clearCookie(AUTH_COOKIE, options);
};

module.exports = { AUTH_COOKIE, signToken, setAuthCookie, clearAuthCookie };
