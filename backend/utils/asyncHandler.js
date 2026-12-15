/**
 * PHẦN CHUNG - Bọc controller async để không phải viết try/catch ở mọi hàm.
 * Nếu controller throw lỗi (hoặc Promise bị reject) -> chuyển sang errorHandler qua next(err).
 *
 * Dùng: router.get('/', asyncHandler(async (req, res) => { ... }))
 */
const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
