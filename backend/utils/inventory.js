/**
 * THÀNH VIÊN 4 - HIẾU | NFR10 - Trừ / hoàn tồn kho khi đặt hàng (nhất quán dữ liệu)
 *
 * Vấn đề: 2 người cùng mua sản phẩm chỉ còn 1 cái. Nếu làm kiểu "đọc tồn kho -> kiểm tra -> trừ"
 * thì cả 2 đều đọc được 1 -> cả 2 đều trừ -> tồn kho -1 (bán quá số lượng).
 *
 * Cách giải: trừ "có điều kiện" trong MỘT lệnh atomic của MongoDB:
 *     updateOne({ productId, quantity: { $gte: qty } }, { $inc: { quantity: -qty } })
 * MongoDB đảm bảo lệnh này chạy nguyên tử trên 1 document -> chỉ 1 người trừ được, người còn lại modifiedCount = 0.
 *
 * Đơn có nhiều sản phẩm: trừ lần lượt; nếu 1 sản phẩm thất bại -> HOÀN lại các sản phẩm đã trừ trước đó (rollback thủ công).
 * (MongoDB standalone trên máy dev không hỗ trợ transaction, nên dùng cách bù trừ này.)
 */
const Inventory = require('../models/Inventory');
const AppError = require('./AppError');
const logger = require('./logger');

/**
 * Hoàn lại tồn kho cho các dòng đã trừ
 * @param {Array<{productId, quantity}>} lines
 */
const releaseStock = async (lines) => {
    for (const line of lines) {
        try {
            // eslint-disable-next-line no-await-in-loop
            await Inventory.updateOne({ productId: line.productId }, { $inc: { quantity: line.quantity }, $set: { lastUpdated: new Date() } });
        } catch (error) {
            // Không hoàn được -> ghi log mức error để xử lý tay (không được im lặng)
            logger.error('Release stock failed - cần kiểm tra tồn kho thủ công', { productId: String(line.productId), quantity: line.quantity, error: error.message });
        }
    }
};

/**
 * Trừ tồn kho cho tất cả dòng. Thất bại ở dòng nào -> hoàn lại các dòng trước rồi ném lỗi 409.
 * @param {Array<{productId, quantity, title}>} lines
 * @returns {Promise<Array>} các dòng đã trừ (để rollback nếu bước sau lỗi)
 */
const reserveStock = async (lines) => {
    const reserved = [];
    for (const line of lines) {
        // eslint-disable-next-line no-await-in-loop
        const result = await Inventory.updateOne(
            { productId: line.productId, quantity: { $gte: line.quantity } },
            { $inc: { quantity: -line.quantity }, $set: { lastUpdated: new Date() } }
        );
        if (result.modifiedCount === 0) {
            // eslint-disable-next-line no-await-in-loop
            await releaseStock(reserved);
            throw new AppError(409, `Sản phẩm "${line.title}" không đủ số lượng trong kho, vui lòng cập nhật giỏ hàng`);
        }
        reserved.push(line);
    }
    return reserved;
};

module.exports = { reserveStock, releaseStock };
