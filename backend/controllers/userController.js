/**
 * ============================================================================
 * THÀNH VIÊN 1 - CƯỜNG | THÔNG TIN CÁ NHÂN (USER PROFILE)
 * ----------------------------------------------------------------------------
 * FR05 Xem / cập nhật thông tin    GET /api/users/profile, PUT /api/users/profile (multipart, field ảnh: avatar)
 * FR06 Đổi mật khẩu                PUT /api/users/change-password
 * Tất cả route đều cần đăng nhập (verifyToken) -> req.user đã có sẵn.
 * ============================================================================
 */
const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');
const { signToken, setAuthCookie } = require('../utils/token');
const { AVATAR_DIR } = require('../middlewares/upload');

const PHONE_REGEX = /^[0-9+\-\s]{8,20}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_.]{3,30}$/;

// Xoá file vừa upload nếu dữ liệu không hợp lệ (tránh rác trong thư mục uploads)
const removeUploadedFile = (file) => {
    if (file) fs.unlink(file.path, () => {});
};

// FR05 - Lấy thông tin cá nhân của user đang đăng nhập
exports.getProfile = async (req, res) => {
    res.json({ success: true, data: req.user });
};

/**
 * FR05 - Cập nhật họ tên, số điện thoại, username, ảnh đại diện
 * Body (multipart/form-data hoặc JSON): { fullName?, phone?, username? } + file "avatar" (tuỳ chọn)
 * Email KHÔNG cho đổi ở đây (đổi email cần xác nhận lại - ngoài phạm vi).
 */
exports.updateProfile = async (req, res) => {
    const { fullName, phone, username } = req.body;
    const errors = [];

    if (fullName !== undefined && String(fullName).trim().length > 100) {
        errors.push({ field: 'fullName', message: 'Họ tên tối đa 100 ký tự' });
    }
    if (phone !== undefined && phone !== '' && !PHONE_REGEX.test(String(phone))) {
        errors.push({ field: 'phone', message: 'Số điện thoại không hợp lệ' });
    }
    if (username !== undefined && !USERNAME_REGEX.test(String(username).trim())) {
        errors.push({ field: 'username', message: 'Username 3-30 ký tự, chỉ gồm chữ, số, dấu _ và .' });
    }
    if (errors.length) {
        removeUploadedFile(req.file);
        throw new AppError(400, 'Thông tin không hợp lệ', errors);
    }

    const user = await User.findById(req.user._id);

    if (username !== undefined && String(username).trim() !== user.username) {
        if (await User.exists({ username: String(username).trim(), _id: { $ne: user._id } })) {
            removeUploadedFile(req.file);
            throw new AppError(409, 'Username đã được sử dụng');
        }
        user.username = String(username).trim();
    }
    if (fullName !== undefined) user.fullName = String(fullName).trim();
    if (phone !== undefined) user.phone = String(phone).trim();

    // Có upload ảnh mới -> lưu đường dẫn mới, xoá ảnh cũ (nếu là ảnh do mình upload)
    if (req.file) {
        const oldAvatar = user.avatarURL;
        user.avatarURL = `/uploads/avatars/${req.file.filename}`;
        if (oldAvatar && oldAvatar.startsWith('/uploads/avatars/')) {
            fs.unlink(path.join(AVATAR_DIR, path.basename(oldAvatar)), () => {});
        }
    }

    await user.save();
    logger.info('Profile updated', { userId: String(user._id), requestId: req.id });
    res.json({ success: true, message: 'Cập nhật thông tin thành công', data: user.toJSON() });
};

/**
 * FR06 - Đổi mật khẩu
 * Body: { currentPassword, newPassword, confirmPassword }
 * Sau khi đổi: tăng tokenVersion -> đăng xuất mọi thiết bị khác, cấp cookie mới cho thiết bị hiện tại.
 */
exports.changePassword = async (req, res) => {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');
    const { confirmPassword } = req.body;

    if (!currentPassword || !newPassword) throw new AppError(400, 'Vui lòng nhập đủ mật khẩu hiện tại và mật khẩu mới');
    if (newPassword.length < 6 || newPassword.length > 72) throw new AppError(400, 'Mật khẩu mới phải từ 6 đến 72 ký tự');
    if (confirmPassword !== undefined && confirmPassword !== newPassword) throw new AppError(400, 'Mật khẩu xác nhận không khớp');
    if (newPassword === currentPassword) throw new AppError(400, 'Mật khẩu mới phải khác mật khẩu hiện tại');

    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.comparePassword(currentPassword))) throw new AppError(400, 'Mật khẩu hiện tại không đúng');

    user.password = newPassword; // pre-save hook sẽ hash lại
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    setAuthCookie(res, signToken(user));
    logger.info('Password changed', { userId: String(user._id), requestId: req.id });
    res.json({ success: true, message: 'Đổi mật khẩu thành công' });
};
