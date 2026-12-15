/**
 * PHẦN CHUNG - NFR09 (Xử lý lỗi: phân biệt lỗi Client 4xx / Server 5xx)
 *
 * Mọi lỗi "biết trước" (dữ liệu sai, không có quyền, hết hàng...) đều throw new AppError(statusCode, message).
 *  - statusCode 4xx -> lỗi phía client (người dùng gửi sai), errorHandler log mức warn
 *  - Lỗi không lường trước (bug, mất kết nối DB...) -> không phải AppError -> errorHandler trả 500, log mức error
 *
 * Ví dụ: throw new AppError(404, 'Không tìm thấy sản phẩm');
 */
class AppError extends Error {
    constructor(statusCode, message, details) {
        super(message);
        this.statusCode = statusCode;
        this.details = details; // thông tin thêm (vd: danh sách field lỗi), có thể bỏ trống
        this.isOperational = true;
    }
}

module.exports = AppError;
