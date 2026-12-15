/**
 * ============================================================================
 * THÀNH VIÊN 4 - HIẾU | ĐẶT HÀNG (ORDER)
 * ----------------------------------------------------------------------------
 * FR30 Tính tổng tiền (xem trước)   POST /api/orders/preview   { addressId?, couponCode? }
 * FR25 Đặt hàng từ giỏ hàng          POST /api/orders           { addressId, paymentMethod, couponCode?, note? }
 * FR26 Tạo đơn hàng mới (Order + OrderItem) và lưu database
 * FR31 Xác nhận đặt hàng             GET  /api/orders/:id       (trả về đầy đủ đơn + sản phẩm + thanh toán)
 *
 * Sau khi tạo đơn, frontend gọi tiếp API thanh toán (paymentController):
 *   COD    -> POST /api/payments/cod
 *   PayPal -> POST /api/payments/paypal -> trang PayPal giả lập -> POST /api/payments/paypal/:id/confirm
 *
 * Phối hợp:
 *  - TV3 (Minh): lấy giỏ hàng (utils/cart.js), địa chỉ (models/Address)
 *  - TV6 (Thảo): kiểm tra coupon (utils/coupon.js), tạo thông báo (utils/notify.js)
 *  - TV5 (Bình): dùng lại GET /api/orders/:id cho trang chi tiết đơn (FR33, FR37 kiểm tra quyền sở hữu)
 * ============================================================================
 */
const mongoose = require('mongoose');
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const Payment = require('../models/Payment');
const Address = require('../models/Address');
const Cart = require('../models/Cart');
const Coupon = require('../models/Coupon');
const Product = require('../models/Product');
const Inventory = require('../models/Inventory');
const Offer = require('../models/Offer');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');
const { getCartDetail } = require('../utils/cart');
const { calculateOrderTotals, FREE_SHIPPING_THRESHOLD, SHIPPING_FEE } = require('../utils/pricing');
const { reserveStock, releaseStock } = require('../utils/inventory');
const { createNotification } = require('../utils/notify');

const PAYMENT_METHODS = ['COD', 'PAYPAL'];

// Mã đơn ngắn gọn để hiển thị (8 ký tự cuối của _id)
const orderCode = (id) => String(id).slice(-8).toUpperCase();

// Kiểm tra địa chỉ giao hàng thuộc về user (không cho dùng địa chỉ của người khác)
const getOwnAddress = async (addressId, userId) => {
    if (!mongoose.isValidObjectId(addressId)) throw new AppError(400, 'Vui lòng chọn địa chỉ giao hàng hợp lệ');
    const address = await Address.findOne({ _id: addressId, userId }).lean();
    if (!address) throw new AppError(400, 'Địa chỉ giao hàng không tồn tại');
    return address;
};

// Lấy giỏ hàng và kiểm tra còn đặt được không (giỏ trống / có sản phẩm hết hàng -> 400)
const getCheckoutCart = async (userId) => {
    const cart = await getCartDetail(userId);
    if (cart.items.length === 0) throw new AppError(400, 'Giỏ hàng trống, không thể đặt hàng');
    const invalid = cart.items.filter((i) => !i.available);
    if (invalid.length) {
        throw new AppError(
            400,
            'Một số sản phẩm trong giỏ không còn đủ hàng, vui lòng cập nhật giỏ hàng',
            invalid.map((i) => ({ productId: i.productId, title: i.title, message: i.issue }))
        );
    }
    return cart;
};

// Lấy danh sách hàng cần thanh toán từ 1 trong 3 nguồn: Giỏ hàng | Thắng đấu giá | Best Offer đã duyệt
const resolveCheckoutSource = async (userId, { auctionProductId, offerId } = {}) => {
    if (auctionProductId) {
        if (!mongoose.isValidObjectId(auctionProductId)) throw new AppError(400, 'ID sản phẩm đấu giá không hợp lệ');
        const product = await Product.findOne({ _id: auctionProductId, status: 'active' }).lean();
        if (!product || !product.isAuction) throw new AppError(404, 'Không tìm thấy phiên đấu giá');
        if (!product.auctionEndTime || new Date(product.auctionEndTime) > new Date()) {
            throw new AppError(400, 'Phiên đấu giá chưa kết thúc');
        }
        if (String(product.highestBidder) !== String(userId)) {
            throw new AppError(403, 'Bạn không phải người chiến thắng phiên đấu giá này');
        }
        if (product.auctionWinnerOrderId) {
            throw new AppError(409, 'Phiên đấu giá này đã được tạo đơn hàng thanh toán');
        }
        const inv = await Inventory.findOne({ productId: product._id }).select('quantity').lean();
        if (!inv || inv.quantity < 1) throw new AppError(400, 'Sản phẩm đấu giá hiện đã hết hàng');

        const unitPrice = Math.round(Number(product.currentBid ?? product.startingPrice ?? product.price) * 100) / 100;
        const item = {
            _id: product._id,
            productId: product._id,
            sellerId: product.sellerId,
            title: `${product.title} (Thắng đấu giá)`,
            image: product.images?.[0] || '',
            price: unitPrice,
            quantity: 1,
            lineTotal: unitPrice,
            available: true,
        };
        return { mode: 'AUCTION', auctionProductId: product._id, cart: { items: [item], subtotal: unitPrice, totalQuantity: 1, hasIssues: false } };
    }

    if (offerId) {
        if (!mongoose.isValidObjectId(offerId)) throw new AppError(400, 'ID đề nghị trả giá không hợp lệ');
        const offer = await Offer.findById(offerId).lean();
        if (!offer) throw new AppError(404, 'Không tìm thấy đề nghị trả giá');
        if (String(offer.buyerId) !== String(userId)) throw new AppError(403, 'Bạn không có quyền thanh toán đề nghị này');
        if (offer.status !== 'accepted') throw new AppError(400, 'Đề nghị trả giá chưa được chấp nhận hoặc đã được đặt hàng');

        const product = await Product.findOne({ _id: offer.productId, status: 'active' }).lean();
        if (!product) throw new AppError(404, 'Sản phẩm không còn tồn tại');
        const inv = await Inventory.findOne({ productId: product._id }).select('quantity').lean();
        if (!inv || inv.quantity < offer.quantity) throw new AppError(400, `Kho chỉ còn ${inv?.quantity || 0} sản phẩm`);

        const lineTotal = Math.round(offer.offerPrice * offer.quantity * 100) / 100;
        const item = {
            _id: offer._id,
            productId: product._id,
            sellerId: product.sellerId,
            title: `${product.title} (Giá thoả thuận)`,
            image: product.images?.[0] || '',
            price: offer.offerPrice,
            quantity: offer.quantity,
            lineTotal,
            available: true,
        };
        return { mode: 'OFFER', offerId: offer._id, cart: { items: [item], subtotal: lineTotal, totalQuantity: offer.quantity, hasIssues: false } };
    }

    const cart = await getCheckoutCart(userId);
    return { mode: 'CART', cart };
};

/**
 * FR30 - Xem trước tổng tiền ở trang Checkout (chưa tạo đơn, chưa trừ kho)
 * Body: { couponCode?, auctionProductId?, offerId? }
 */
exports.previewOrder = async (req, res) => {
    const { cart } = await resolveCheckoutSource(req.user._id, {
        auctionProductId: req.body.auctionProductId,
        offerId: req.body.offerId,
    });
    const totals = await calculateOrderTotals({ cart, couponCode: req.body.couponCode, userId: req.user._id });

    res.json({
        success: true,
        data: {
            items: cart.items,
            subtotal: totals.subtotal,
            discount: totals.discount,
            shippingFee: totals.shippingFee,
            total: totals.total,
            couponCode: totals.coupon ? totals.coupon.code : null,
            shippingPolicy: { fee: SHIPPING_FEE, freeFrom: FREE_SHIPPING_THRESHOLD },
        },
    });
};

/**
 * FR25, FR26 - Đặt hàng từ giỏ hàng
 * Body: { addressId, paymentMethod: 'COD' | 'PAYPAL', couponCode?, note? }
 *
 * Các bước (thứ tự quan trọng để dữ liệu luôn nhất quán - NFR10):
 *  1. Kiểm tra phương thức thanh toán + địa chỉ thuộc user
 *  2. Lấy giỏ hàng, kiểm tra từng sản phẩm còn bán + đủ tồn kho
 *  3. Tính tiền (giá hiện tại + coupon + phí ship) - server tự tính
 *  4. Trừ tồn kho (atomic, có rollback)
 *  5. Tăng lượt dùng coupon (atomic, chỉ khi còn lượt)
 *  6. Tạo Order + OrderItem
 *  7. Làm trống giỏ hàng
 *  Bước 5/6/7 lỗi -> hoàn tác: trả lại kho, trả lại lượt coupon, xoá đơn dở dang.
 *  8. Tạo thông báo (lỗi cũng không ảnh hưởng đơn hàng)
 */
exports.createOrder = async (req, res) => {
    const userId = req.user._id;
    const { addressId, couponCode, auctionProductId, offerId } = req.body;
    const paymentMethod = String(req.body.paymentMethod || '').toUpperCase();
    const note = String(req.body.note || '').trim().slice(0, 500);

    // ----- Bước 1: phương thức thanh toán (FR27) + địa chỉ -----
    if (!PAYMENT_METHODS.includes(paymentMethod)) throw new AppError(400, 'Phương thức thanh toán phải là COD hoặc PAYPAL');
    const address = await getOwnAddress(addressId, userId);

    // ----- Bước 2: nguồn hàng (giỏ hàng / thắng đấu giá / best offer) + kiểm tra tồn kho -----
    const source = await resolveCheckoutSource(userId, { auctionProductId, offerId });
    const { cart, mode } = source;

    // ----- Bước 3: tính tiền (FR30) -----
    const totals = await calculateOrderTotals({ cart, couponCode, userId });

    // ----- Bước 4: trừ tồn kho (ném 409 nếu không đủ, đã tự rollback) -----
    const stockLines = cart.items.map((i) => ({ productId: i.productId, quantity: i.quantity, title: i.title }));
    const reserved = await reserveStock(stockLines);

    let couponReserved = false;
    let order = null;
    try {
        // ----- Bước 5: tăng lượt dùng coupon, chỉ thành công khi usedCount < maxUsage -----
        if (totals.coupon) {
            const result = await Coupon.updateOne(
                { _id: totals.coupon._id, isActive: true, $expr: { $lt: ['$usedCount', '$maxUsage'] } },
                { $inc: { usedCount: 1 } }
            );
            if (result.modifiedCount === 0) throw new AppError(409, 'Mã giảm giá vừa hết lượt sử dụng, vui lòng bỏ mã và đặt lại');
            couponReserved = true;
        }

        // ----- Bước 6: tạo Order (FR26) + OrderItem -----
        order = await Order.create({
            buyerId: userId,
            addressId: address._id,
            // Lưu bản chụp địa chỉ: user sửa/xoá địa chỉ sau này đơn vẫn giữ đúng địa chỉ lúc đặt
            shippingAddress: {
                fullName: address.fullName,
                phone: address.phone,
                street: address.street,
                city: address.city,
                state: address.state,
                country: address.country,
            },
            subtotal: totals.subtotal,
            shippingFee: totals.shippingFee,
            discount: totals.discount,
            totalPrice: totals.total,
            couponId: totals.coupon ? totals.coupon._id : null,
            couponCode: totals.coupon ? totals.coupon.code : null,
            paymentMethod,
            paymentStatus: 'unpaid',
            status: 'pending',
            note,
        });

        await OrderItem.insertMany(
            cart.items.map((i) => ({
                orderId: order._id,
                productId: i.productId,
                sellerId: i.sellerId,
                title: i.title,
                image: i.image,
                quantity: i.quantity,
                unitPrice: i.price, // giá tại thời điểm đặt
            }))
        );

        // ----- Bước 7: cập nhật trạng thái nguồn hàng (giỏ hàng / đấu giá / best offer) -----
        if (mode === 'CART') {
            await Cart.updateOne({ userId }, { $set: { items: [] } });
        } else if (mode === 'AUCTION') {
            const settled = await Product.updateOne(
                { _id: source.auctionProductId, auctionWinnerOrderId: null },
                { $set: { auctionWinnerOrderId: order._id } }
            );
            if (settled.modifiedCount === 0) throw new AppError(409, 'Phiên đấu giá này đã được thanh toán trước đó');
        } else if (mode === 'OFFER') {
            const settled = await Offer.updateOne(
                { _id: source.offerId, buyerId: userId, status: 'accepted' },
                { $set: { status: 'ordered', orderId: order._id } }
            );
            if (settled.modifiedCount === 0) throw new AppError(409, 'Đề nghị trả giá này đã được đặt hàng trước đó');
        }
    } catch (error) {
        // ----- Hoàn tác khi có lỗi giữa chừng -----
        await releaseStock(reserved);
        if (couponReserved) await Coupon.updateOne({ _id: totals.coupon._id }, { $inc: { usedCount: -1 } });
        if (order) {
            await OrderItem.deleteMany({ orderId: order._id });
            await Order.deleteOne({ _id: order._id });
        }
        logger.error('Create order failed - rolled back', { userId: String(userId), requestId: req.id, error: error.message });
        throw error;
    }

    // ----- Bước 8: thông báo (TV6) -----
    await createNotification({
        userId,
        type: 'order',
        title: `Đặt hàng thành công #${orderCode(order._id)}`,
        message: `Tổng thanh toán $${order.totalPrice} - ${paymentMethod === 'COD' ? 'thanh toán khi nhận hàng' : 'thanh toán qua PayPal'}.`,
        link: `/orders/${order._id}`,
    });

    logger.info('Order created', { orderId: String(order._id), userId: String(userId), total: order.totalPrice, paymentMethod, requestId: req.id });

    res.status(201).json({
        success: true,
        message: 'Đặt hàng thành công',
        data: { ...order.toObject(), orderCode: orderCode(order._id) },
    });
};

/**
 * FR31 (TV4) + FR33, FR37 (TV5) - Chi tiết 1 đơn hàng
 * Chỉ chủ đơn mới xem được: đơn của người khác -> 403.
 */
exports.getOrderById = async (req, res) => {
    const order = await Order.findById(req.params.id).lean();
    if (!order) throw new AppError(404, 'Không tìm thấy đơn hàng');
    if (String(order.buyerId) !== String(req.user._id)) throw new AppError(403, 'Bạn không có quyền xem đơn hàng này');

    const [items, payments] = await Promise.all([
        OrderItem.find({ orderId: order._id }).lean(),
        Payment.find({ orderId: order._id }).sort({ createdAt: -1 }).lean(),
    ]);

    res.json({ success: true, data: { ...order, orderCode: orderCode(order._id), items, payments } });
};
