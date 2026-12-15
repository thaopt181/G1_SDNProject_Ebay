/**
 * THÀNH VIÊN 4 - HIẾU | FR30 - Tính tổng tiền đơn hàng
 *
 * Công thức:
 *   subtotal    = Σ (giá hiện tại × số lượng)            -- tiền hàng (lấy từ giỏ, utils/cart.js của TV3)
 *   discount    = tiền giảm từ coupon                    -- utils/coupon.js của TV6
 *   shippingFee = 0 nếu (subtotal - discount) >= $100, ngược lại $5
 *   total       = subtotal - discount + shippingFee
 *
 * Hàm này dùng cho cả xem trước (POST /api/orders/preview) và tạo đơn (POST /api/orders)
 * -> 2 nơi luôn ra cùng một con số. Server tự tính, KHÔNG nhận số tiền từ client.
 */
const { evaluateCoupon } = require('./coupon');
const { round2 } = require('./money');

const SHIPPING_FEE = 5; // USD
const FREE_SHIPPING_THRESHOLD = 100; // USD

const calcShippingFee = (amountAfterDiscount) => (amountAfterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE);

/**
 * @param {Object} p
 * @param {Object} p.cart        kết quả getCartDetail(userId)
 * @param {string} [p.couponCode]
 * @param {ObjectId} p.userId
 */
const calculateOrderTotals = async ({ cart, couponCode, userId }) => {
    const subtotal = cart.subtotal;

    let coupon = null;
    let discount = 0;
    if (couponCode && String(couponCode).trim()) {
        const result = await evaluateCoupon({ code: couponCode, userId, cartItems: cart.items, subtotal });
        coupon = result.coupon;
        discount = result.discount;
    }

    const shippingFee = calcShippingFee(subtotal - discount);
    const total = round2(subtotal - discount + shippingFee);

    return { subtotal, discount, shippingFee, total, coupon };
};

module.exports = { SHIPPING_FEE, FREE_SHIPPING_THRESHOLD, calcShippingFee, calculateOrderTotals };
