/**
 * PHẦN CHUNG - Hàm định dạng + nhãn tiếng Việt cho các trạng thái, danh mục, đếm ngược đấu giá, đã xem gần đây
 */

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const formatPrice = (value) => usd.format(Number(value) || 0);

export const getBidIncrement = (price) => {
    const value = Number(price) || 0;
    if (value < 1) return 0.05;
    if (value < 5) return 0.25;
    if (value < 25) return 0.5;
    if (value < 100) return 1;
    if (value < 250) return 2.5;
    if (value < 500) return 5;
    if (value < 1000) return 10;
    if (value < 2500) return 25;
    if (value < 5000) return 50;
    return 100;
};

export const formatDate = (value) =>
    value ? new Date(value).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '';

export const FALLBACK_IMAGE =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="#f3f4f6"/><text x="200" y="205" text-anchor="middle" font-family="Arial,sans-serif" font-size="18" fill="#9ca3af">Không có ảnh</text></svg>'
    );

// Ảnh: đường dẫn /uploads/... (proxy sang backend) hoặc link http đầy đủ
export const imageUrl = (path) => path || FALLBACK_IMAGE;

export const onImgError = (e) => {
    if (e.currentTarget.dataset.fallbackApplied) return;
    e.currentTarget.dataset.fallbackApplied = '1';
    e.currentTarget.src = FALLBACK_IMAGE;
};

// Nhãn tiếng Việt cho danh mục (giữ nguyên tên gốc trong DB để API/smoke test ổn định)
export const CATEGORY_VI = {
    Electronics: 'Điện tử & Công nghệ',
    Fashion: 'Thời trang',
    'Home & Garden': 'Nhà cửa & Đời sống',
    Sports: 'Thể thao & Dã ngoại',
    'Toys & Hobbies': 'Đồ chơi & Sưu tầm',
    Books: 'Sách & Học tập',
};

export const categoryLabel = (name) => CATEGORY_VI[name] || name || 'Danh mục';

// Đếm ngược thời gian phiên đấu giá
export const formatCountdown = (endTime, nowMs = Date.now()) => {
    if (!endTime) return '';
    const diff = new Date(endTime).getTime() - nowMs;
    if (diff <= 0) return 'Đã kết thúc';
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((diff % (1000 * 60)) / 1000);
    const pad = (n) => String(n).padStart(2, '0');
    if (days > 0) return `${days} ngày ${pad(hours)}:${pad(mins)}:${pad(secs)}`;
    return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
};

// Lưu & đọc sản phẩm đã xem gần đây (localStorage)
const RECENT_KEY = 'ebay_recently_viewed';

export const saveRecentlyViewed = (product) => {
    if (!product?._id) return;
    try {
        const list = JSON.parse(localStorage.getItem(RECENT_KEY)) || [];
        const entry = {
            _id: product._id,
            title: product.title,
            price: product.price,
            images: product.images?.slice(0, 1) || [],
            stock: product.stock ?? 0,
            avgRating: product.avgRating || 0,
            numReviews: product.numReviews || 0,
            isAuction: !!product.isAuction,
            currentBid: product.currentBid,
            auctionEndTime: product.auctionEndTime,
        };
        const next = [entry, ...list.filter((item) => item._id !== product._id)].slice(0, 10);
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
        // Bỏ qua nếu trình duyệt chặn localStorage
    }
};

export const getRecentlyViewed = () => {
    try {
        return JSON.parse(localStorage.getItem(RECENT_KEY)) || [];
    } catch {
        return [];
    }
};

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
