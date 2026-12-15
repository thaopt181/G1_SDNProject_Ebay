/**
 * THÀNH VIÊN 3 (MINH) + THÀNH VIÊN 4 (HIẾU) | Model Inventory - tồn kho (NFR10)
 *
 * Schema của thầy: Inventory { productId, quantity, lastUpdated }
 *  - TV3 đọc quantity để kiểm tra tồn kho khi thêm vào giỏ hàng.
 *  - TV4 trừ quantity khi đặt hàng (trừ "có điều kiện" để không bao giờ bị âm - xem utils/inventory.js).
 */
const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema({
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, unique: true },
    quantity: { type: Number, required: true, min: 0, default: 0 },
    lastUpdated: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Inventory', inventorySchema, 'inventories');
