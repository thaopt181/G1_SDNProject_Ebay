/**
 * THÀNH VIÊN 1 - CƯỜNG | FR07, NFR02, NFR03 - Middleware xác thực JWT
 *
 * Lấy token theo thứ tự:
 *   1. Cookie httpOnly 'access_token' (trình duyệt / frontend React)
 *   2. Header "Authorization: Bearer <token>" (Postman, app mobile) - giống mẫu Slot 9-10 của thầy
 *
 * Kiểm tra:
 *   - Token đúng chữ ký, chưa hết hạn (jwt.verify)
 *   - User còn tồn tại
 *   - tokenVersion trong token == tokenVersion trong DB (đã logout / đổi mật khẩu -> token cũ vô hiệu)
 *   - Tài khoản đã xác nhận email
 * Thành công -> req.user = user (không có password) để controller dùng (req.user._id).
 */
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { AUTH_COOKIE } = require('../utils/token');

const getTokenFromRequest = (req) => {
    if (req.cookies && req.cookies[AUTH_COOKIE]) return req.cookies[AUTH_COOKIE];
    const header = req.headers.authorization || '';
    if (header.startsWith('Bearer ')) return header.slice(7);
    return null;
};

const verifyToken = async (req, res, next) => {
    try {
        const token = getTokenFromRequest(req);
        if (!token) throw new AppError(401, 'Bạn cần đăng nhập để thực hiện chức năng này');

        let payload;
        try {
            payload = jwt.verify(token, process.env.JWT_SECRET);
        } catch (e) {
            throw new AppError(401, 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn, vui lòng đăng nhập lại');
        }

        const user = await User.findById(payload.id).lean();
        if (!user) throw new AppError(401, 'Tài khoản không tồn tại');
        if ((user.tokenVersion || 0) !== payload.v) throw new AppError(401, 'Phiên đăng nhập đã kết thúc, vui lòng đăng nhập lại');
        if (!user.isVerified) throw new AppError(403, 'Tài khoản chưa xác nhận email');

        // Bỏ các field nội bộ trước khi gắn vào req (getProfile trả thẳng req.user cho client)
        delete user.password;
        delete user.tokenVersion;
        delete user.__v;
        req.user = user;
        next();
    } catch (error) {
        next(error);
    }
};

// Xác thực "không bắt buộc": có token hợp lệ -> gắn req.user, không có / sai -> vẫn cho qua như khách.
// Dùng cho route công khai nhưng muốn biết ai đang xem (vd: TV6 - danh sách đánh giá trả thêm myReview).
const optionalAuth = (req, res, next) => {
    if (!getTokenFromRequest(req)) return next();
    verifyToken(req, res, () => next());
};

// NFR03 - Phân quyền theo role (vd: authorize('buyer')) - dùng khi hệ thống có thêm seller/admin
const authorize = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
        return next(new AppError(403, 'Bạn không có quyền truy cập chức năng này'));
    }
    next();
};

module.exports = { verifyToken, optionalAuth, authorize };
