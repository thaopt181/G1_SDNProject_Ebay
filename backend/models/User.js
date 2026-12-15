/**
 * THÀNH VIÊN 1 - CƯỜNG | Model User (FR01 - FR07, NFR01)
 *
 * Bám schema của thầy (clone_ebay_mongoDB.pdf): username, email, password, role, avatarURL
 * Thêm cho đúng yêu cầu:
 *  - fullName, phone       : FR05 cập nhật thông tin cá nhân
 *  - isVerified + token    : FR02 xác nhận email
 *  - tokenVersion          : FR04 đăng xuất -> tăng version để vô hiệu hoá JWT cũ
 */
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            minlength: 3,
            maxlength: 30,
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Email không hợp lệ'],
        },
        // select: false -> mặc định KHÔNG trả password khi query (phải .select('+password') mới lấy)
        password: { type: String, required: true, minlength: 6, select: false },
        role: { type: String, enum: ['buyer', 'seller', 'admin'], default: 'buyer' },
        fullName: { type: String, trim: true, maxlength: 100, default: '' },
        phone: { type: String, trim: true, maxlength: 20, default: '' },
        avatarURL: { type: String, default: '' },

        // ---- FR02: xác nhận email ----
        isVerified: { type: Boolean, default: false },
        verifyEmailToken: { type: String, select: false }, // lưu bản HASH (sha256) của token, không lưu token gốc
        verifyEmailExpires: { type: Date, select: false },

        // ---- FR04: đăng xuất / đổi mật khẩu -> tăng số này, JWT cũ (mang version cũ) sẽ bị từ chối ----
        tokenVersion: { type: Number, default: 0 },
    },
    { timestamps: true }
);

// NFR01: hash mật khẩu bằng bcrypt TRƯỚC KHI lưu (chỉ khi password bị thay đổi)
userSchema.pre('save', async function hashPassword(next) {
    if (!this.isModified('password')) return next();
    this.password = await bcrypt.hash(this.password, 10);
    next();
});

// So sánh mật khẩu người dùng nhập với bản hash trong DB
userSchema.methods.comparePassword = function comparePassword(plainPassword) {
    return bcrypt.compare(plainPassword, this.password);
};

// Khi trả JSON ra ngoài: xoá các field nhạy cảm (phòng trường hợp lỡ select)
userSchema.set('toJSON', {
    transform: (doc, ret) => {
        delete ret.password;
        delete ret.verifyEmailToken;
        delete ret.verifyEmailExpires;
        delete ret.tokenVersion;
        delete ret.__v;
        return ret;
    },
});

module.exports = mongoose.model('User', userSchema, 'users');
