/**
 * ============================================================================
 * THÀNH VIÊN 1 - CƯỜNG | QUẢN LÝ TÀI KHOẢN (AUTHENTICATION)
 * ----------------------------------------------------------------------------
 * FR01 Đăng ký           POST /api/auth/register
 * FR02 Xác nhận email    POST /api/auth/verify-email   (+ POST /api/auth/resend-verification)
 * FR03 Đăng nhập         POST /api/auth/login
 * FR04 Đăng xuất         POST /api/auth/logout
 * FR07 JWT               (tạo token ở login - xem utils/token.js, kiểm tra ở middlewares/auth.js)
 * NFR01 Hash mật khẩu bằng bcrypt (models/User.js - pre save)
 * NFR04 CSRF             GET  /api/auth/csrf-token
 * ============================================================================
 */
const crypto = require('crypto');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');
const { sendEmail, isEmailConfigured } = require('../utils/sendEmail');
const { signToken, setAuthCookie, clearAuthCookie } = require('../utils/token');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_.]{3,30}$/;
const VERIFY_TOKEN_TTL = 24 * 60 * 60 * 1000; // link xác nhận có hiệu lực 24 giờ

// Hash token xác nhận trước khi lưu DB: lộ DB cũng không dùng được token
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// Sinh username từ email nếu người dùng không nhập (vd: hieu.tran@gmail.com -> hieu.tran4821)
const generateUsername = async (email) => {
    const base = email.split('@')[0].replace(/[^a-zA-Z0-9_.]/g, '').slice(0, 20) || 'user';
    for (let i = 0; i < 5; i++) {
        const candidate = `${base}${Math.floor(1000 + Math.random() * 9000)}`;
        // eslint-disable-next-line no-await-in-loop
        if (!(await User.exists({ username: candidate }))) return candidate;
    }
    return `${base}${Date.now()}`;
};

// Tạo token xác nhận, lưu hash vào user, gửi email chứa link
const createAndSendVerification = async (user) => {
    const rawToken = crypto.randomBytes(32).toString('hex');
    user.verifyEmailToken = hashToken(rawToken);
    user.verifyEmailExpires = new Date(Date.now() + VERIFY_TOKEN_TTL);
    await user.save();

    const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0];
    const verifyUrl = `${clientUrl}/verify-email?token=${rawToken}`;

    await sendEmail({
        to: user.email,
        subject: 'Xác nhận tài khoản eBay Clone',
        text: `Chào ${user.username}, bấm vào link sau để kích hoạt tài khoản (hết hạn sau 24 giờ): ${verifyUrl}`,
        html: `<p>Chào <b>${user.username}</b>,</p>
               <p>Bấm vào nút dưới đây để kích hoạt tài khoản (link hết hạn sau 24 giờ):</p>
               <p><a href="${verifyUrl}" style="background:#0064d2;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">Xác nhận email</a></p>`,
    });
    return verifyUrl;
};

// Khi chưa cấu hình SMTP và không chạy production: trả link xác nhận trong response để dev/tester bấm được
const devVerifyUrl = (url) => (!isEmailConfigured() && process.env.NODE_ENV !== 'production' ? url : undefined);

/**
 * FR01 - Đăng ký tài khoản bằng email + mật khẩu
 * Body: { email, password, confirmPassword, username? }
 */
exports.register = async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const { confirmPassword } = req.body;
    const username = req.body.username ? String(req.body.username).trim() : '';

    // 1. Kiểm tra dữ liệu đầu vào -> sai thì 400 (lỗi client)
    const errors = [];
    if (!EMAIL_REGEX.test(email)) errors.push({ field: 'email', message: 'Email không hợp lệ' });
    if (password.length < 6 || password.length > 72) errors.push({ field: 'password', message: 'Mật khẩu phải từ 6 đến 72 ký tự' });
    if (confirmPassword !== undefined && confirmPassword !== password) {
        errors.push({ field: 'confirmPassword', message: 'Mật khẩu xác nhận không khớp' });
    }
    if (username && !USERNAME_REGEX.test(username)) {
        errors.push({ field: 'username', message: 'Username 3-30 ký tự, chỉ gồm chữ, số, dấu _ và .' });
    }
    if (errors.length) throw new AppError(400, 'Dữ liệu đăng ký không hợp lệ', errors);

    // 2. Email / username đã tồn tại -> 409 Conflict
    if (await User.exists({ email })) throw new AppError(409, 'Email đã được sử dụng');
    if (username && (await User.exists({ username }))) throw new AppError(409, 'Username đã được sử dụng');

    // 3. Tạo user (password tự hash ở pre-save hook - NFR01), isVerified = false
    const user = new User({ email, password, username: username || (await generateUsername(email)), role: 'buyer' });
    await user.save();

    // 4. FR02: gửi email xác nhận
    const verifyUrl = await createAndSendVerification(user);
    logger.info('User registered', { userId: String(user._id), requestId: req.id });

    res.status(201).json({
        success: true,
        message: 'Đăng ký thành công! Vui lòng kiểm tra email để kích hoạt tài khoản.',
        data: { email: user.email, username: user.username },
        devVerifyUrl: devVerifyUrl(verifyUrl),
    });
};

/**
 * FR02 - Xác nhận email
 * Body: { token } (token lấy từ link trong email)
 */
exports.verifyEmail = async (req, res) => {
    const token = String(req.body.token || '');
    if (!token) throw new AppError(400, 'Thiếu token xác nhận');

    const user = await User.findOne({
        verifyEmailToken: hashToken(token),
        verifyEmailExpires: { $gt: new Date() },
    }).select('+verifyEmailToken +verifyEmailExpires');

    if (!user) throw new AppError(400, 'Link xác nhận không hợp lệ hoặc đã hết hạn');

    user.isVerified = true;
    user.verifyEmailToken = undefined;
    user.verifyEmailExpires = undefined;
    await user.save();

    logger.info('Email verified', { userId: String(user._id), requestId: req.id });
    res.json({ success: true, message: 'Xác nhận email thành công, bạn có thể đăng nhập.' });
};

/**
 * FR02 - Gửi lại email xác nhận (khi link hết hạn / không nhận được)
 * Luôn trả cùng một thông báo -> không để lộ email nào đã đăng ký
 */
exports.resendVerification = async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    let verifyUrl;
    const user = await User.findOne({ email });
    if (user && !user.isVerified) verifyUrl = await createAndSendVerification(user);

    res.json({
        success: true,
        message: 'Nếu email tồn tại và chưa kích hoạt, chúng tôi đã gửi lại link xác nhận.',
        devVerifyUrl: devVerifyUrl(verifyUrl),
    });
};

/**
 * FR03 - Đăng nhập bằng email + password
 * Thành công: set cookie httpOnly access_token + trả token (cho Postman / mobile dùng Bearer)
 */
exports.login = async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!email || !password) throw new AppError(400, 'Vui lòng nhập email và mật khẩu');

    const user = await User.findOne({ email }).select('+password');

    // Không nói rõ sai email hay sai mật khẩu -> tránh kẻ xấu dò email
    if (!user || !(await user.comparePassword(password))) {
        logger.warn('Login failed', { email, ip: req.ip, requestId: req.id });
        throw new AppError(401, 'Email hoặc mật khẩu không đúng');
    }
    if (!user.isVerified) {
        throw new AppError(403, 'Tài khoản chưa xác nhận email. Vui lòng kiểm tra hộp thư.', [{ code: 'EMAIL_NOT_VERIFIED' }]);
    }

    const token = signToken(user);
    setAuthCookie(res, token);
    logger.info('User logged in', { userId: String(user._id), requestId: req.id });

    res.json({ success: true, message: 'Đăng nhập thành công', data: { user: user.toJSON(), token } });
};

/**
 * FR04 - Đăng xuất
 * Tăng tokenVersion -> mọi JWT đã phát trước đó đều hết hiệu lực (kể cả token đang nằm ở Postman/thiết bị khác)
 */
exports.logout = async (req, res) => {
    await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
    clearAuthCookie(res);
    logger.info('User logged out', { userId: String(req.user._id), requestId: req.id });
    res.json({ success: true, message: 'Đã đăng xuất' });
};

// NFR04 - Trả CSRF token (cookie csrf_token đã được middleware issueCsrfToken phát)
exports.getCsrfToken = (req, res) => {
    res.json({ success: true, data: { csrfToken: req.csrfToken } });
};
