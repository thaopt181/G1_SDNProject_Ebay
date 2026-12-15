/**
 * ============================================================================
 * THÀNH VIÊN 5 - BÌNH | LỊCH SỬ ĐƠN HÀNG (ORDER HISTORY)
 * ----------------------------------------------------------------------------
 * FR32 Xem lịch sử đơn hàng     GET /api/orders/my-orders?status=&page=&limit=
 * FR34 Theo dõi trạng thái      lọc theo status + đếm số đơn mỗi trạng thái (tab trên giao diện)
 * FR33 Chi tiết đơn hàng        GET /api/orders/:id  (dùng chung orderController.getOrderById với TV4)
 * FR37 Quyền sở hữu             luôn lọc theo buyerId = user đang đăng nhập -> không bao giờ thấy đơn người khác
 * ============================================================================
 */
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const AppError = require('../utils/AppError');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');

const orderCode = (id) => String(id).slice(-8).toUpperCase();

exports.getMyOrders = async (req, res) => {
    const { page, limit, skip } = getPagination(req.query, 10, 50);
    const filter = { buyerId: req.user._id }; // FR37: chỉ đơn của chính mình

    if (req.query.status) {
        if (!Order.ORDER_STATUS.includes(req.query.status)) throw new AppError(400, 'Trạng thái đơn hàng không hợp lệ');
        filter.status = req.query.status;
    }

    const [orders, total, statusCounts] = await Promise.all([
        Order.find(filter)
            .select('orderDate createdAt status paymentStatus paymentMethod totalPrice discount couponCode')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        Order.countDocuments(filter),
        // FR34: đếm số đơn theo từng trạng thái để hiện trên tab
        Order.aggregate([{ $match: { buyerId: req.user._id } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);

    // Lấy sản phẩm của các đơn trong trang hiện tại (1 query) để hiện ảnh xem trước + số lượng
    const items = await OrderItem.find({ orderId: { $in: orders.map((o) => o._id) } })
        .select('orderId title image quantity')
        .lean();
    const itemsByOrder = new Map();
    items.forEach((item) => {
        const key = String(item.orderId);
        if (!itemsByOrder.has(key)) itemsByOrder.set(key, []);
        itemsByOrder.get(key).push(item);
    });

    const data = orders.map((o) => {
        const list = itemsByOrder.get(String(o._id)) || [];
        return {
            ...o,
            orderCode: orderCode(o._id),
            firstItem: list[0] ? { title: list[0].title, image: list[0].image } : null,
            itemCount: list.length,
            totalQuantity: list.reduce((s, i) => s + i.quantity, 0),
        };
    });

    const counts = { all: 0 };
    Order.ORDER_STATUS.forEach((s) => {
        counts[s] = 0;
    });
    statusCounts.forEach((c) => {
        counts[c._id] = c.count;
        counts.all += c.count;
    });

    res.json({ success: true, data: { items: data, pagination: buildPaginationMeta(page, limit, total), counts } });
};
