/**
 * PHẦN CHUNG - Cấu hình Express app (tách khỏi server.js để dễ test / dễ đọc)
 *
 * Thứ tự middleware rất quan trọng:
 *  requestId -> bảo mật (helmet, cors) -> parse body/cookie -> log -> static -> rate limit + CSRF -> routes -> 404 -> errorHandler
 */
const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');

const logger = require('./utils/logger');
const requestId = require('./middlewares/requestId');
const { apiLimiter } = require('./middlewares/rateLimiter');
const { issueCsrfToken, verifyCsrfToken } = require('./middlewares/csrf');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();

// Khi chạy sau Nginx / load balancer: lấy đúng IP thật của client (cho rate limit + log)
app.set('trust proxy', 1);

// ===== 1. Định danh request + bảo mật header =====
app.use(requestId);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })); // cho phép frontend hiển thị ảnh /uploads
app.use(
    cors({
        origin: (process.env.CLIENT_URL || 'http://localhost:5173').split(','),
        credentials: true, // cho phép gửi cookie (JWT, CSRF) giữa frontend và backend
    })
);

// ===== 2. Parse body + cookie =====
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

// ===== 3. Log HTTP request (NFR08): console + logs/access.log, có requestId và thời gian xử lý =====
morgan.token('id', (req) => req.id);
const httpLogFormat = ':date[iso] :id :remote-addr :method :url :status :res[content-length] - :response-time ms';
app.use(morgan(httpLogFormat, { stream: logger.accessStream }));
if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

// ===== 4. File tĩnh: ảnh sản phẩm, avatar (Slot 12 - Upload) =====
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { maxAge: '7d' }));

// ===== 5. Toàn bộ /api: giới hạn request + chống CSRF =====
app.use('/api', apiLimiter, issueCsrfToken, verifyCsrfToken);

app.get('/api/health', (req, res) => {
    res.json({ success: true, message: 'eBay Buyer API is running', time: new Date().toISOString() });
});

// ===== 6. Routes của từng thành viên =====
app.use('/api/auth', require('./routes/authRoutes')); // TV1 - Cường
app.use('/api/users', require('./routes/userRoutes')); // TV1 - Cường
app.use('/api/products', require('./routes/productRoutes')); // TV2 - Hà (+ reviews của TV6)
app.use('/api/categories', require('./routes/categoryRoutes')); // TV2 - Hà
app.use('/api/cart', require('./routes/cartRoutes')); // TV3 - Hoàng Minh
app.use('/api/addresses', require('./routes/addressRoutes')); // TV3 - Hoàng Minh
app.use('/api/orders', require('./routes/orderRoutes')); // TV4 - Hiếu (+ lịch sử đơn của TV5)
app.use('/api/payments', require('./routes/paymentRoutes')); // TV4 - Hiếu
app.use('/api/returns', require('./routes/returnRoutes')); // TV5 - Bình
app.use('/api/reviews', require('./routes/reviewRoutes')); // TV6 - Thảo
app.use('/api/coupons', require('./routes/couponRoutes')); // TV6 - Thảo
app.use('/api/notifications', require('./routes/notificationRoutes')); // TV6 - Thảo
app.use('/api/wishlist', require('./routes/wishlistRoutes')); // Danh sách theo dõi (Watchlist)
app.use('/api/auctions', require('./routes/auctionRoutes')); // Đấu giá (Auction)
app.use('/api/offers', require('./routes/offerRoutes')); // Trả giá (Best Offer)

// ===== 7. Production: phục vụ luôn bản build React (frontend/dist) =====
const clientDist = path.join(__dirname, '..', 'frontend', 'dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get(/^\/(?!api|uploads).*/, (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

// ===== 8. Xử lý lỗi (luôn đặt cuối cùng) =====
app.use(notFound);
app.use(errorHandler);

module.exports = app;
