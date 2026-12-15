/**
 * THÀNH VIÊN 6 - THẢO | FR43, FR44 - Kiểm tra coupon + tính tiền giảm
 *
 * Dùng chung cho:
 *  - TV6: POST /api/coupons/validate (người dùng bấm "Áp dụng" ở trang thanh toán)
 *  - TV4: POST /api/orders (kiểm tra LẠI khi tạo đơn - không tin số tiền giảm do client gửi)
 *
 * Các điều kiện kiểm tra (FR43), sai điều kiện nào -> throw AppError với thông báo rõ ràng:
 *  1. Mã tồn tại + đang bật
 *  2. Trong thời hạn (startDate <= hiện tại <= endDate)
 *  3. Còn lượt (usedCount < maxUsage)
 *  4. User chưa vượt giới hạn dùng (perUserLimit) - đếm các đơn không bị huỷ đã dùng mã
 *  5. Mã theo sản phẩm (productId) -> giỏ phải có sản phẩm đó, chỉ giảm trên tiền của sản phẩm đó
 *  6. Giá trị đơn >= minOrderValue
 * Tính tiền giảm (FR44): eligibleSubtotal * discountPercent%, không vượt maxDiscountAmount, không vượt tổng đơn.
 */
const Coupon = require('../models/Coupon');
const Order = require('../models/Order');
const AppError = require('./AppError');
const { round2 } = require('./money');

const formatDate = (d) => new Date(d).toLocaleDateString('vi-VN');

/**
 * @param {Object} p
 * @param {string} p.code       mã người dùng nhập
 * @param {ObjectId} p.userId
 * @param {Array}  p.cartItems  danh sách dòng giỏ hàng (từ utils/cart.js getCartDetail)
 * @param {number} p.subtotal   tổng tiền hàng
 * @returns {{ coupon, discount, eligibleSubtotal }}
 */
const evaluateCoupon = async ({ code, userId, cartItems, subtotal }) => {
    const normalized = String(code || '').trim().toUpperCase();
    if (!normalized) throw new AppError(400, 'Vui lòng nhập mã giảm giá');

    const coupon = await Coupon.findOne({ code: normalized }).populate('productId', 'title').lean();
    if (!coupon || !coupon.isActive) throw new AppError(404, 'Mã giảm giá không tồn tại');

    const now = new Date();
    if (now < coupon.startDate) throw new AppError(400, `Mã giảm giá chưa đến thời gian sử dụng (từ ${formatDate(coupon.startDate)})`);
    if (now > coupon.endDate) throw new AppError(400, 'Mã giảm giá đã hết hạn');
    if (coupon.usedCount >= coupon.maxUsage) throw new AppError(400, 'Mã giảm giá đã hết lượt sử dụng');

    const usedByUser = await Order.countDocuments({ buyerId: userId, couponId: coupon._id, status: { $ne: 'cancelled' } });
    if (usedByUser >= coupon.perUserLimit) {
        throw new AppError(400, `Bạn đã dùng mã này ${usedByUser} lần (tối đa ${coupon.perUserLimit} lần)`);
    }

    // Mã theo sản phẩm: chỉ tính trên tiền của sản phẩm đó
    let eligibleSubtotal = subtotal;
    if (coupon.productId) {
        const lines = cartItems.filter((i) => i.available && String(i.productId) === String(coupon.productId._id));
        if (lines.length === 0) throw new AppError(400, `Mã chỉ áp dụng cho sản phẩm "${coupon.productId.title}"`);
        eligibleSubtotal = round2(lines.reduce((s, i) => s + i.lineTotal, 0));
    }

    if (subtotal < coupon.minOrderValue) {
        throw new AppError(400, `Đơn hàng tối thiểu $${coupon.minOrderValue} mới dùng được mã này`);
    }

    let discount = round2((eligibleSubtotal * coupon.discountPercent) / 100);
    if (coupon.maxDiscountAmount !== null && coupon.maxDiscountAmount !== undefined) {
        discount = Math.min(discount, coupon.maxDiscountAmount);
    }
    discount = Math.min(discount, subtotal);

    return { coupon, discount: round2(discount), eligibleSubtotal };
};

module.exports = { evaluateCoupon };
