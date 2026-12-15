/**
 * THÀNH VIÊN 3 - HOÀNG MINH | FR19 - Tính chi tiết giỏ hàng
 *
 * Dùng chung cho:
 *  - TV3: GET /api/cart (hiển thị giỏ hàng)
 *  - TV4: POST /api/orders (tạo đơn từ giỏ hàng)
 *  - TV6: POST /api/coupons/validate (tính tiền giảm theo giỏ hàng)
 *
 * Giá luôn lấy giá HIỆN TẠI của sản phẩm. Mỗi dòng có cờ available + issue để báo:
 *  sản phẩm ngừng bán / hết hàng / số lượng trong giỏ vượt tồn kho.
 */
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Inventory = require('../models/Inventory');
const { round2 } = require('./money');

const getCartDetail = async (userId) => {
    const cart = await Cart.findOne({ userId }).lean();
    if (!cart || cart.items.length === 0) {
        return { items: [], subtotal: 0, totalQuantity: 0, hasIssues: false };
    }

    const productIds = cart.items.map((i) => i.productId);
    const [products, inventories] = await Promise.all([
        Product.find({ _id: { $in: productIds } }).select('title price images status sellerId').lean(),
        Inventory.find({ productId: { $in: productIds } }).select('productId quantity').lean(),
    ]);
    const productMap = new Map(products.map((p) => [String(p._id), p]));
    const stockMap = new Map(inventories.map((inv) => [String(inv.productId), inv.quantity]));

    const items = cart.items.map((item) => {
        const product = productMap.get(String(item.productId));
        const stock = stockMap.get(String(item.productId)) ?? 0;

        let issue = null;
        if (!product || product.status !== 'active') issue = 'Sản phẩm không còn được bán';
        else if (stock === 0) issue = 'Sản phẩm đã hết hàng';
        else if (item.quantity > stock) issue = `Chỉ còn ${stock} sản phẩm trong kho`;

        const price = product ? product.price : 0;
        return {
            _id: item._id, // itemId dùng cho PUT/DELETE /api/cart/:itemId
            productId: item.productId,
            title: product ? product.title : 'Sản phẩm không tồn tại',
            image: product?.images?.[0] || '',
            price,
            sellerId: product?.sellerId,
            quantity: item.quantity,
            stock,
            lineTotal: round2(price * item.quantity),
            available: !issue,
            issue,
        };
    });

    const availableItems = items.filter((i) => i.available);
    return {
        items,
        subtotal: round2(availableItems.reduce((sum, i) => sum + i.lineTotal, 0)), // tạm tính (chỉ tính dòng hợp lệ)
        totalQuantity: items.reduce((sum, i) => sum + i.quantity, 0),
        hasIssues: availableItems.length !== items.length,
    };
};

module.exports = { getCartDetail };
