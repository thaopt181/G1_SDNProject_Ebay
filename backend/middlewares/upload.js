/**
 * THÀNH VIÊN 1 - CƯỜNG | FR05 - Upload ảnh đại diện (theo Slot 12 - Upload & Download Files, dùng multer)
 *
 * - Lưu file vào backend/uploads/avatars/
 * - Chỉ nhận ảnh (jpg, png, webp, gif), tối đa 2MB
 * - Tên file = userId-thờigian.đuôi -> không trùng, không dùng tên gốc của người dùng (tránh path traversal)
 */
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const AppError = require('../utils/AppError');

const AVATAR_DIR = path.join(__dirname, '..', 'uploads', 'avatars');
if (!fs.existsSync(AVATAR_DIR)) fs.mkdirSync(AVATAR_DIR, { recursive: true });

const ALLOWED_TYPES = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif',
};

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, AVATAR_DIR),
    filename: (req, file, cb) => cb(null, `${req.user._id}-${Date.now()}${ALLOWED_TYPES[file.mimetype]}`),
});

const fileFilter = (req, file, cb) => {
    if (ALLOWED_TYPES[file.mimetype]) return cb(null, true);
    cb(new AppError(400, 'Chỉ chấp nhận file ảnh JPG, PNG, WEBP hoặc GIF'));
};

const uploadAvatar = multer({ storage, fileFilter, limits: { fileSize: 2 * 1024 * 1024 } }).single('avatar');

module.exports = { uploadAvatar, AVATAR_DIR };
