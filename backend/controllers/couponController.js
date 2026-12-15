/**
 * ============================================================================
 * THÀNH VIÊN 6 - THẢO | MÃ GIẢM GIÁ (COUPON)
 * ----------------------------------------------------------------------------
 * FR42, FR43, FR44  POST /api/coupons/validate   { code } -> kiểm tra mã + tính tiền giảm theo giỏ hàng hiện tại
 *                   GET  /api/coupons/available  -> danh sách mã user còn dùng được
 * Tích hợp vào đặt hàng (phối hợp TV4): utils/coupon.js được orderController gọi lại khi tạo đơn.
 * ============================================================================
 */
const Coupon = require('../models/Coupon');
const Order = require('../models/Order');
const AppError = require('../utils/AppError');
const { evaluateCoupon } = require('../utils/coupon');
const { getCartDetail } = require('../utils/cart');
const { round2 } = require('../utils/money');

// FR42 - FR44: kiểm tra mã với giỏ hàng hiện tại của user
exports.validateCoupon = async (req, res) => {
    const cart = await getCartDetail(req.user._id);
    if (cart.subtotal <= 0) throw new AppError(400, 'Giỏ hàng trống, không thể áp dụng mã giảm giá');

    const { coupon, discount, eligibleSubtotal } = await evaluateCoupon({
        code: req.body.code,
        userId: req.user._id,
        cartItems: cart.items,
        subtotal: cart.subtotal,
    });

    res.json({
        success: true,
        message: `Áp dụng mã ${coupon.code} thành công, giảm $${discount}`,
        data: {
            code: coupon.code,
            description: coupon.description,
            discountPercent: coupon.discountPercent,
            maxDiscountAmount: coupon.maxDiscountAmount,
            appliesTo: coupon.productId ? coupon.productId.title : 'Toàn bộ đơn hàng',
            subtotal: cart.subtotal,
            eligibleSubtotal,
            discount,
            totalAfterDiscount: round2(cart.subtotal - discount), // chưa gồm phí giao hàng
        },
    });
};

// Danh sách mã còn hiệu lực, còn lượt, và user chưa dùng hết số lần cho phép
exports.getAvailableCoupons = async (req, res) => {
    const now = new Date();
    const coupons = await Coupon.find({
        isActive: true,
        startDate: { $lte: now },
        endDate: { $gte: now },
        $expr: { $lt: ['$usedCount', '$maxUsage'] },
    })
        .populate('productId', 'title')
        .sort({ endDate: 1 })
        .lean();

    // Đếm số lần user đã dùng từng mã (1 query aggregate thay vì N query)
    const usage = await Order.aggregate([
        { $match: { buyerId: req.user._id, couponId: { $in: coupons.map((c) => c._id) }, status: { $ne: 'cancelled' } } },
        { $group: { _id: '$couponId', count: { $sum: 1 } } },
    ]);
    const usageMap = new Map(usage.map((u) => [String(u._id), u.count]));

    const data = coupons
        .map((c) => ({
            _id: c._id,
            code: c.code,
            description: c.description,
            discountPercent: c.discountPercent,
            maxDiscountAmount: c.maxDiscountAmount,
            minOrderValue: c.minOrderValue,
            endDate: c.endDate,
            appliesTo: c.productId ? c.productId.title : 'Toàn bộ đơn hàng',
            remainingUses: c.maxUsage - c.usedCount,
            userRemaining: c.perUserLimit - (usageMap.get(String(c._id)) || 0),
        }))
        .filter((c) => c.userRemaining > 0);

    res.json({ success: true, data });
};
