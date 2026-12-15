/**
 * PHẦN CHUNG - Đọc tham số phân trang ?page=&limit= từ query, có giới hạn để tránh client xin quá nhiều dữ liệu.
 * Dùng cho: danh sách sản phẩm (TV2), lịch sử đơn (TV5), thông báo + đánh giá (TV6).
 */
const getPagination = (query, defaultLimit = 12, maxLimit = 50) => {
    const page = Math.max(parseInt(query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), maxLimit);
    return { page, limit, skip: (page - 1) * limit };
};

const buildPaginationMeta = (page, limit, total) => ({
    page,
    limit,
    total,
    totalPages: Math.max(Math.ceil(total / limit), 1),
});

module.exports = { getPagination, buildPaginationMeta };
