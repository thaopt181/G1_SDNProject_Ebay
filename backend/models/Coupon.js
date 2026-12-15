/**
 * THÀNH VIÊN 6 - THẢO | Model Coupon (FR42 - FR44)
 *
 * Schema của thầy: code, discountPercent, startDate, endDate, maxUsage, productId
 * Thêm các điều kiện mà đề yêu cầu kiểm tra (FR43):
 *  - minOrderValue     : giá trị đơn tối thiểu
 *  - maxDiscountAmount : giảm tối đa bao nhiêu tiền (null = không giới hạn)
 *  - usedCount         : đã dùng bao nhiêu lượt (so với maxUsage -> "số lượng mã còn lại")
 *  - perUserLimit      : mỗi user được dùng tối đa mấy lần ("giới hạn sử dụng")
 *  - productId         : nếu có -> chỉ giảm cho sản phẩm đó (voucher theo sản phẩm), null -> giảm cả đơn
 */
const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema(
    {
        code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 30 },
        description: { type: String, default: '' },
        discountPercent: { type: Number, required: true, min: 1, max: 100 },
        maxDiscountAmount: { type: Number, default: null, min: 0 },
        minOrderValue: { type: Number, default: 0, min: 0 },
        startDate: { type: Date, required: true },
        endDate: { type: Date, required: true },
        maxUsage: { type: Number, required: true, min: 1 },
        usedCount: { type: Number, default: 0, min: 0 },
        perUserLimit: { type: Number, default: 1, min: 1 },
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

couponSchema.index({ isActive: 1, endDate: 1 });

module.exports = mongoose.model('Coupon', couponSchema, 'coupons');
