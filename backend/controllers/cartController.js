/**
 * ============================================================================
 * THÀNH VIÊN 3 - HOÀNG MINH | GIỎ HÀNG (CART)
 * ----------------------------------------------------------------------------
 * FR19 Xem giỏ hàng          GET    /api/cart
 * FR16 Thêm vào giỏ          POST   /api/cart              { productId, quantity }
 * FR17 Cập nhật số lượng      PUT    /api/cart/:itemId      { quantity }
 * FR18 Xoá sản phẩm          DELETE /api/cart/:itemId
 *      Xoá toàn bộ giỏ       DELETE /api/cart
 * FR20 Đồng bộ Local→Server  POST   /api/cart/sync         { items: [{ productId, quantity }] }
 *
 * Giỏ hàng khi CHƯA đăng nhập lưu ở localStorage (frontend - CartContext.jsx).
 * Khi đăng nhập, frontend gọi /api/cart/sync để gộp giỏ local vào giỏ trên server.
 *
 * Luôn kiểm tra tồn kho (Inventory) trước khi thêm / tăng số lượng.
 * ============================================================================
 */
const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Inventory = require('../models/Inventory');
const AppError = require('../utils/AppError');
const { getCartDetail } = require('../utils/cart');

const MAX_QTY_PER_ITEM = 99;
const MAX_CART_ITEMS = 50;

// Lấy giỏ của user, chưa có thì tạo mới (upsert -> an toàn khi 2 request cùng lúc)
const getOrCreateCart = (userId) =>
    Cart.findOneAndUpdate({ userId }, { $setOnInsert: { userId, items: [] } }, { upsert: true, new: true });

const parseQuantity = (value, fallback) => {
    const qty = value === undefined ? fallback : Number(value);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY_PER_ITEM) {
        throw new AppError(400, `Số lượng phải là số nguyên từ 1 đến ${MAX_QTY_PER_ITEM}`);
    }
    return qty;
};

// Lấy sản phẩm đang bán + tồn kho, không có -> 404
const getSellableProduct = async (productId) => {
    if (!mongoose.isValidObjectId(productId)) throw new AppError(400, 'productId không hợp lệ');
    const [product, inventory] = await Promise.all([
        Product.findOne({ _id: productId, status: 'active' }).select('_id title').lean(),
        Inventory.findOne({ productId }).select('quantity').lean(),
    ]);
    if (!product) throw new AppError(404, 'Sản phẩm không tồn tại hoặc đã ngừng bán');
    return { product, stock: inventory ? inventory.quantity : 0 };
};

// FR19 - Xem giỏ hàng: sản phẩm, số lượng, tạm tính
exports.getCart = async (req, res) => {
    res.json({ success: true, data: await getCartDetail(req.user._id) });
};

// FR16 - Thêm sản phẩm vào giỏ (đã có thì cộng dồn số lượng)
exports.addToCart = async (req, res) => {
    const { productId } = req.body;
    const quantity = parseQuantity(req.body.quantity, 1);
    const { stock } = await getSellableProduct(productId);

    const cart = await getOrCreateCart(req.user._id);
    const existing = cart.items.find((i) => String(i.productId) === String(productId));
    const newQuantity = (existing ? existing.quantity : 0) + quantity;

    // Kiểm tra tồn kho TRƯỚC khi thêm
    if (stock === 0) throw new AppError(400, 'Sản phẩm đã hết hàng');
    if (newQuantity > stock) {
        throw new AppError(400, `Chỉ còn ${stock} sản phẩm trong kho${existing ? ` (giỏ của bạn đã có ${existing.quantity})` : ''}`);
    }
    if (newQuantity > MAX_QTY_PER_ITEM) throw new AppError(400, `Tối đa ${MAX_QTY_PER_ITEM} sản phẩm cho mỗi mặt hàng`);

    if (existing) {
        existing.quantity = newQuantity;
    } else {
        if (cart.items.length >= MAX_CART_ITEMS) throw new AppError(400, `Giỏ hàng tối đa ${MAX_CART_ITEMS} mặt hàng`);
        cart.items.push({ productId, quantity });
    }
    await cart.save();

    res.status(201).json({ success: true, message: 'Đã thêm vào giỏ hàng', data: await getCartDetail(req.user._id) });
};

// FR17 - Thay đổi số lượng của 1 dòng trong giỏ
exports.updateCartItem = async (req, res) => {
    const quantity = parseQuantity(req.body.quantity);
    const cart = await Cart.findOne({ userId: req.user._id });
    const item = cart && cart.items.id(req.params.itemId);
    if (!item) throw new AppError(404, 'Không tìm thấy sản phẩm trong giỏ hàng');

    const { stock } = await getSellableProduct(item.productId);
    if (quantity > stock) throw new AppError(400, `Chỉ còn ${stock} sản phẩm trong kho`);

    item.quantity = quantity;
    await cart.save();
    res.json({ success: true, message: 'Đã cập nhật số lượng', data: await getCartDetail(req.user._id) });
};

// FR18 - Xoá 1 sản phẩm khỏi giỏ
exports.removeCartItem = async (req, res) => {
    // Lọc theo cả userId + items._id: không phải giỏ của mình / không có item -> matchedCount = 0
    // (không dùng modifiedCount vì timestamps luôn cập nhật updatedAt)
    const result = await Cart.updateOne(
        { userId: req.user._id, 'items._id': req.params.itemId },
        { $pull: { items: { _id: req.params.itemId } } }
    );
    if (result.matchedCount === 0) throw new AppError(404, 'Không tìm thấy sản phẩm trong giỏ hàng');
    res.json({ success: true, message: 'Đã xoá sản phẩm khỏi giỏ', data: await getCartDetail(req.user._id) });
};

// Xoá toàn bộ giỏ hàng
exports.clearCart = async (req, res) => {
    await Cart.updateOne({ userId: req.user._id }, { $set: { items: [] } });
    res.json({ success: true, message: 'Đã xoá toàn bộ giỏ hàng', data: await getCartDetail(req.user._id) });
};

/**
 * FR20 - Đồng bộ giỏ hàng Local (localStorage) lên Server khi đăng nhập
 * Quy tắc gộp: sản phẩm đã có trên server -> cộng số lượng; vượt tồn kho -> giảm về bằng tồn kho.
 * Sản phẩm không hợp lệ / hết hàng -> bỏ qua và báo trong warnings (không làm hỏng cả request).
 */
exports.syncCart = async (req, res) => {
    const localItems = Array.isArray(req.body.items) ? req.body.items.slice(0, MAX_CART_ITEMS) : null;
    if (!localItems) throw new AppError(400, 'items phải là một mảng');

    const cart = await getOrCreateCart(req.user._id);
    const warnings = [];

    for (const local of localItems) {
        const qty = Number(local.quantity);
        if (!mongoose.isValidObjectId(local.productId) || !Number.isInteger(qty) || qty < 1) continue;

        // eslint-disable-next-line no-await-in-loop
        const product = await Product.findOne({ _id: local.productId, status: 'active' }).select('title').lean();
        // eslint-disable-next-line no-await-in-loop
        const inventory = await Inventory.findOne({ productId: local.productId }).select('quantity').lean();
        const stock = inventory ? inventory.quantity : 0;

        if (!product || stock === 0) {
            warnings.push(`${product ? product.title : 'Một sản phẩm'} đã hết hàng hoặc ngừng bán nên không được thêm`);
            continue;
        }

        const existing = cart.items.find((i) => String(i.productId) === String(local.productId));
        const wanted = (existing ? existing.quantity : 0) + qty;
        const finalQty = Math.min(wanted, stock, MAX_QTY_PER_ITEM);
        if (finalQty < wanted) warnings.push(`${product.title}: chỉ còn ${stock} sản phẩm, đã điều chỉnh số lượng`);

        if (existing) existing.quantity = finalQty;
        else if (cart.items.length < MAX_CART_ITEMS) cart.items.push({ productId: local.productId, quantity: finalQty });
    }

    await cart.save();
    res.json({ success: true, message: 'Đã đồng bộ giỏ hàng', data: await getCartDetail(req.user._id), warnings });
};
