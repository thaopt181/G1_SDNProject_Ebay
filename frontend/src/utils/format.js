/**
 * PHẦN CHUNG - Hàm định dạng + nhãn tiếng Việt cho các trạng thái
 */

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const formatPrice = (value) => usd.format(Number(value) || 0);

export const formatDate = (value) =>
    value ? new Date(value).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '';

// Ảnh: đường dẫn /uploads/... (proxy sang backend) hoặc link http đầy đủ
export const imageUrl = (path) => path || 'https://placehold.co/400x400?text=No+Image';

// TV5 - FR34: trạng thái đơn hàng
export const ORDER_STATUS = {
    pending: { label: 'Chờ xác nhận', variant: 'warning' },
    shipping: { label: 'Đang giao', variant: 'info' },
    completed: { label: 'Hoàn thành', variant: 'success' },
    cancelled: { label: 'Đã huỷ', variant: 'secondary' },
};

// TV4 - trạng thái thanh toán
export const PAYMENT_STATUS = {
    unpaid: { label: 'Chưa thanh toán', variant: 'secondary' },
    paid: { label: 'Đã thanh toán', variant: 'success' },
    failed: { label: 'Thanh toán lỗi', variant: 'danger' },
    refunded: { label: 'Đã hoàn tiền', variant: 'dark' },
};

export const PAYMENT_METHOD = { COD: 'Thanh toán khi nhận hàng (COD)', PAYPAL: 'PayPal' };

// TV5 - FR36: trạng thái hoàn trả + lý do
export const RETURN_STATUS = {
    pending: { label: 'Chờ xử lý', variant: 'warning' },
    approved: { label: 'Đã chấp nhận', variant: 'info' },
    rejected: { label: 'Bị từ chối', variant: 'danger' },
    completed: { label: 'Đã hoàn tiền', variant: 'success' },
};

export const RETURN_REASONS = {
    damaged: 'Sản phẩm bị hỏng / vỡ',
    wrong_item: 'Giao sai sản phẩm',
    not_as_described: 'Không đúng mô tả',
    missing_parts: 'Thiếu phụ kiện / bộ phận',
    changed_mind: 'Đổi ý, không muốn mua nữa',
    other: 'Lý do khác',
};
