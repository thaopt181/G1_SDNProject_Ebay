/**
 * THÀNH VIÊN 3 - HOÀNG MINH | Model Address (FR21 - FR24)
 * Schema của thầy: userId, fullName, phone, street, city, state, country, isDefault
 * Một user có nhiều địa chỉ, tối đa 1 địa chỉ isDefault = true (logic đảm bảo trong addressController).
 */
const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        fullName: { type: String, required: true, trim: true, maxlength: 100 },
        phone: { type: String, required: true, trim: true, maxlength: 20 },
        street: { type: String, required: true, trim: true, maxlength: 200 },
        city: { type: String, required: true, trim: true, maxlength: 100 },
        state: { type: String, trim: true, maxlength: 100, default: '' },
        country: { type: String, trim: true, maxlength: 100, default: 'Vietnam' },
        isDefault: { type: Boolean, default: false },
    },
    { timestamps: true }
);

// NFR10: mỗi user tối đa 1 địa chỉ mặc định - DB tự chặn nếu 2 request đồng thời cùng đặt mặc định
addressSchema.index({ userId: 1, isDefault: 1 }, { unique: true, partialFilterExpression: { isDefault: true }, name: 'one_default_per_user' });

module.exports = mongoose.model('Address', addressSchema, 'addresses');
