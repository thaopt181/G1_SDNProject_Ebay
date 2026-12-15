/**
 * PHẦN CHUNG - Smoke test toàn bộ API:  npm run smoke
 *
 * - Dùng database RIÊNG (<MONGO_URI>_smoke), tự seed dữ liệu, test xong tự xoá -> không ảnh hưởng dữ liệu dev
 * - Chạy app ngay trong process (không cần bật server trước)
 * - Kiểm tra luồng chính của cả 6 thành viên + các NFR (CSRF, phân quyền, 4xx/5xx, tốc độ)
 * Kết quả: in ✔ / ✘ từng bước, exit code 1 nếu có bước sai (dùng được cho CI).
 */
const path = require('path');
const { execFileSync } = require('child_process');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
process.env.NODE_ENV = 'test';
process.env.RATE_LIMIT_MAX = '100000';
process.env.AUTH_RATE_LIMIT_MAX = '100000';
const baseUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ebay_buyer_g1';
process.env.MONGO_URI = baseUri.replace(/(\/[^/?]+)(\?|$)/, '$1_smoke$2');
// URI không có tên DB -> không tách được DB riêng -> dừng, tránh xoá nhầm DB thật
if (process.env.MONGO_URI === baseUri || !/_smoke(\?|$)/.test(process.env.MONGO_URI)) {
    console.error('MONGO_URI phải có tên database (VD: .../ebay_buyer_g1?...) để smoke test dùng DB riêng.');
    process.exit(1);
}
process.env.JWT_SECRET = process.env.JWT_SECRET || 'smoke-test-secret';

const mongoose = require('mongoose');

let passed = 0;
let failed = 0;
const check = (condition, label, detail) => {
    if (condition) {
        passed += 1;
        console.log(`  ✔ ${label}`);
    } else {
        failed += 1;
        console.log(`  ✘ ${label}`, detail !== undefined ? JSON.stringify(detail).slice(0, 300) : '');
    }
};
const section = (name) => console.log(`\n== ${name}`);

// Client HTTP nhỏ có giữ cookie (JWT + CSRF) như trình duyệt
const createClient = (base) => {
    const cookies = {};
    return async (method, url, body, extraHeaders = {}) => {
        const headers = { 'Content-Type': 'application/json', ...extraHeaders };
        const cookieStr = Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join('; ');
        if (cookieStr) headers.Cookie = cookieStr;
        if (cookies.csrf_token && !('X-CSRF-Token' in extraHeaders)) headers['X-CSRF-Token'] = cookies.csrf_token;
        const res = await fetch(base + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
        res.headers.getSetCookie().forEach((c) => {
            const [pair] = c.split(';');
            const i = pair.indexOf('=');
            const value = pair.slice(i + 1);
            if (value) cookies[pair.slice(0, i)] = value;
            else delete cookies[pair.slice(0, i)];
        });
        const json = await res.json().catch(() => ({}));
        return { status: res.status, ...json };
    };
};

const run = async () => {
    console.log('Smoke DB:', process.env.MONGO_URI.replace(/\/\/.*@/, '//***@'));
    execFileSync(process.execPath, [path.join(__dirname, '..', 'seed', 'seed.js'), '--force'], { env: process.env, stdio: 'ignore' });

    const app = require('../app');
    await mongoose.connect(process.env.MONGO_URI);
    const server = app.listen(0);
    const base = `http://localhost:${server.address().port}/api`;

    const login = async (email, password = '123456') => {
        const c = createClient(base);
        await c('GET', '/auth/csrf-token');
        const r = await c('POST', '/auth/login', { email, password });
        return { c, r };
    };

    try {
        section('Chung / NFR');
        const guest = createClient(base);
        let r = await guest('GET', '/health');
        check(r.status === 200, 'GET /api/health 200');
        r = await guest('POST', '/auth/login', { email: 'x@y.z', password: '1' }, { 'X-CSRF-Token': '' });
        check(r.status === 403, 'POST không có CSRF token -> 403 (NFR04)', r);
        r = await guest('GET', '/khong-ton-tai');
        check(r.status === 404 && r.requestId, '404 có requestId (NFR08, NFR09)');
        r = await guest('GET', '/cart');
        check(r.status === 401, 'Chưa đăng nhập gọi API riêng tư -> 401');

        section('TV1 - Auth & User');
        const u = createClient(base);
        await u('GET', '/auth/csrf-token');
        const email = `smoke${Date.now()}@test.com`;
        r = await u('POST', '/auth/register', { email, password: '123456', confirmPassword: '123456' });
        check(r.status === 201 && r.devVerifyUrl, 'FR01 đăng ký 201 + gửi link xác nhận', r);
        check((await u('POST', '/auth/register', { email, password: '123456' })).status === 409, 'FR01 email trùng -> 409');
        check((await u('POST', '/auth/register', { email: 'bad', password: '1' })).status === 400, 'FR01 dữ liệu sai -> 400');
        check((await u('POST', '/auth/login', { email, password: '123456' })).status === 403, 'FR03 chưa xác nhận email -> 403');
        const token = new URL(r.devVerifyUrl).searchParams.get('token');
        check((await u('POST', '/auth/verify-email', { token })).status === 200, 'FR02 xác nhận email 200');
        check((await u('POST', '/auth/verify-email', { token })).status === 400, 'FR02 dùng lại token -> 400');
        check((await u('POST', '/auth/login', { email, password: 'sai' })).status === 401, 'FR03 sai mật khẩu -> 401');
        r = await u('POST', '/auth/login', { email, password: '123456' });
        check(r.status === 200 && r.data.token && !r.data.user.password, 'FR03 đăng nhập 200, không trả password');
        const bearer = r.data.token;
        r = await createClient(base)('GET', '/users/profile', null, { Authorization: `Bearer ${bearer}` });
        check(r.status === 200, 'FR07 Bearer token (Postman) dùng được');
        r = await u('PUT', '/users/profile', { fullName: 'Smoke Test', phone: '0900000000' });
        check(r.status === 200 && r.data.fullName === 'Smoke Test', 'FR05 cập nhật thông tin');
        check((await u('PUT', '/users/profile', { phone: 'abc' })).status === 400, 'FR05 SĐT sai -> 400');
        check((await u('PUT', '/users/change-password', { currentPassword: 'sai', newPassword: '654321' })).status === 400, 'FR06 sai mật khẩu cũ -> 400');
        check((await u('PUT', '/users/change-password', { currentPassword: '123456', newPassword: '654321', confirmPassword: '654321' })).status === 200, 'FR06 đổi mật khẩu 200');
        check((await u('GET', '/users/profile')).status === 200, 'FR06 thiết bị hiện tại vẫn đăng nhập');
        r = await createClient(base)('GET', '/users/profile', null, { Authorization: `Bearer ${bearer}` });
        check(r.status === 401, 'FR06 token cũ bị vô hiệu sau đổi mật khẩu');
        check((await u('POST', '/auth/logout')).status === 200, 'FR04 đăng xuất 200');
        check((await u('GET', '/users/profile')).status === 401, 'FR04 sau đăng xuất -> 401');

        section('TV2 - Product & Search');
        r = await guest('GET', '/products?limit=40');
        check(r.status === 200 && r.data.items.length > 0 && r.data.pagination.total === 36, 'FR08, FR09 danh sách + phân trang');
        check(r.meta.tookMs < 1000, `NFR05 danh sách < 1s (${r.meta.tookMs}ms)`);
        const products = r.data.items;
        r = await guest('GET', '/products?keyword=iphone');
        check(r.data.items.length === 1 && r.meta.searchMode === 'text', 'FR10 tìm theo tên ($text)');
        r = await guest('GET', '/products/search?keyword=ipho');
        check(r.data.items.length === 1 && r.meta.searchMode === 'regex', 'FR10 tìm một phần tên (regex fallback)');
        const cats = (await guest('GET', '/categories')).data;
        check(cats.length === 6, 'FR11 danh mục');
        r = await guest('GET', `/products?category=${cats[0]._id}&minPrice=10&maxPrice=100&sort=price_asc`);
        const prices = r.data.items.map((p) => p.price);
        check(prices.every((p, i) => p >= 10 && p <= 100 && (i === 0 || p >= prices[i - 1])), 'FR11, FR12, FR13 lọc + sắp xếp');
        check((await guest('GET', '/products?minPrice=50&maxPrice=1')).status === 400, 'FR12 khoảng giá sai -> 400');
        r = await guest('GET', `/products/${products[0]._id}`);
        check(r.status === 200 && r.data.seller && r.data.stock !== undefined && r.meta.tookMs < 1000, `FR14 chi tiết sản phẩm < 1s (${r.meta.tookMs}ms)`);
        check((await guest('GET', '/products/abc')).status === 400, 'id sai định dạng -> 400');
        check((await guest('GET', `/products/${new mongoose.Types.ObjectId()}`)).status === 404, 'Sản phẩm không tồn tại -> 404');

        section('TV3 - Cart & Address');
        const { c: buyer } = await login('buyer@ebay.local');
        const outOfStock = products.find((p) => p.stock === 0);
        const lowStock = products.find((p) => p.stock === 2);
        const cheap = products.find((p) => p.title.includes('Logitech'));
        check((await buyer('POST', '/cart', { productId: outOfStock._id, quantity: 1 })).status === 400, 'FR16 hết hàng -> 400');
        r = await buyer('POST', '/cart', { productId: cheap._id, quantity: 2 });
        check(r.status === 201 && r.data.totalQuantity === 2, 'FR16 thêm vào giỏ');
        const itemId = r.data.items[0]._id;
        check((await buyer('PUT', `/cart/${itemId}`, { quantity: 1 })).data.totalQuantity === 1, 'FR17 cập nhật số lượng');
        check((await buyer('PUT', `/cart/${itemId}`, { quantity: 1000 })).status === 400, 'FR17 số lượng sai -> 400');
        r = await buyer('POST', '/cart/sync', { items: [{ productId: lowStock._id, quantity: 5 }, { productId: outOfStock._id, quantity: 1 }] });
        check(r.status === 200 && r.warnings.length === 2 && r.data.items.find((i) => i.productId === lowStock._id).quantity === 2, 'FR20 đồng bộ giỏ local (giới hạn theo tồn kho)');
        const lowItem = r.data.items.find((i) => i.productId === lowStock._id);
        check((await buyer('DELETE', `/cart/${lowItem._id}`)).status === 200, 'FR18 xoá khỏi giỏ');
        check((await buyer('DELETE', `/cart/${lowItem._id}`)).status === 404, 'FR18 xoá lại -> 404');
        r = await buyer('GET', '/cart');
        check(r.data.subtotal === cheap.price, 'FR19 xem giỏ + tạm tính');

        let addresses = (await buyer('GET', '/addresses')).data;
        check(addresses.filter((a) => a.isDefault).length === 1, 'Địa chỉ: đúng 1 mặc định');
        r = await buyer('POST', '/addresses', { fullName: 'A', phone: '0911111111', street: '1 Street', city: 'HN', isDefault: true });
        check(r.status === 201, 'FR21 thêm địa chỉ');
        const newAddr = r.data._id;
        addresses = (await buyer('GET', '/addresses')).data;
        check(addresses[0]._id === newAddr && addresses.filter((a) => a.isDefault).length === 1, 'FR24 địa chỉ mới thành mặc định, chỉ 1 mặc định');
        check((await buyer('PUT', `/addresses/${newAddr}`, { city: 'Hải Phòng' })).data.city === 'Hải Phòng', 'FR22 sửa địa chỉ');
        check((await buyer('PATCH', `/addresses/${addresses[1]._id}/default`)).status === 200, 'FR24 đặt mặc định');
        check((await buyer('DELETE', `/addresses/${newAddr}`)).status === 200, 'FR23 xoá địa chỉ');
        check((await buyer('POST', '/addresses', { fullName: '', phone: 'x' })).status === 400, 'Địa chỉ thiếu dữ liệu -> 400');
        const addressId = (await buyer('GET', '/addresses')).data[0]._id;

        section('TV6 - Coupon');
        r = await buyer('POST', '/coupons/validate', { code: 'WELCOME10' });
        check(r.status === 200 && r.data.discount === Math.round(cheap.price * 10) / 100, 'FR42-FR44 mã hợp lệ + tính tiền giảm');
        for (const [code, label] of [['EXPIRED50', 'hết hạn'], ['SOLDOUT30', 'hết lượt'], ['TET2027', 'chưa bắt đầu'], ['IPHONE15', 'sai sản phẩm'], ['SAVE20', 'chưa đủ giá trị tối thiểu']]) {
            check((await buyer('POST', '/coupons/validate', { code })).status === 400, `FR43 mã ${label} -> 400`);
        }
        check((await buyer('POST', '/coupons/validate', { code: 'NOPE' })).status === 404, 'FR43 mã không tồn tại -> 404');
        check((await buyer('GET', '/coupons/available')).data.length >= 3, 'Danh sách mã khả dụng');

        section('TV4 - Order & Payment');
        r = await buyer('POST', '/orders/preview', { couponCode: 'WELCOME10' });
        const expectedTotal = Math.round((cheap.price - r.data.discount + r.data.shippingFee) * 100) / 100;
        check(r.status === 200 && r.data.total === expectedTotal && r.data.shippingFee === 5, 'FR30 tính tổng tiền (giảm giá + phí ship)', r.data);
        check((await buyer('POST', '/orders', { addressId, paymentMethod: 'CASH' })).status === 400, 'FR27 phương thức sai -> 400');
        const stockBefore = (await guest('GET', `/products/${cheap._id}`)).data.stock;
        r = await buyer('POST', '/orders', { addressId, paymentMethod: 'COD', couponCode: 'WELCOME10' });
        check(r.status === 201 && r.data.totalPrice === expectedTotal && r.data.status === 'pending', 'FR25, FR26 tạo đơn COD');
        const codOrder = r.data;
        check((await guest('GET', `/products/${cheap._id}`)).data.stock === stockBefore - 1, 'NFR10 trừ tồn kho');
        check((await buyer('GET', '/cart')).data.items.length === 0, 'Giỏ hàng được làm trống sau đặt hàng');
        r = await buyer('POST', '/payments/cod', { orderId: codOrder._id });
        check(r.status === 201 && r.data.payment.method === 'COD', 'FR28 thanh toán COD');
        check((await buyer('POST', '/payments/cod', { orderId: codOrder._id })).data.payment._id === r.data.payment._id, 'FR28 COD idempotent (không tạo trùng)');
        r = await buyer('GET', `/orders/${codOrder._id}`);
        check(r.status === 200 && r.data.items.length === 1 && r.data.payments.length === 1, 'FR31 xác nhận đơn hàng (chi tiết)');

        await buyer('POST', '/cart', { productId: cheap._id, quantity: 2 });
        check((await buyer('POST', '/orders/preview', { couponCode: 'WELCOME10' })).status === 400, 'Coupon vượt giới hạn mỗi người -> 400');
        r = await buyer('POST', '/orders', { addressId, paymentMethod: 'PAYPAL' });
        const ppOrder = r.data;
        check(r.status === 201 && ppOrder.shippingFee === 0, 'Đơn >= $100 miễn phí giao hàng');
        r = await buyer('POST', '/payments/paypal', { orderId: ppOrder._id });
        check(r.status === 201 && r.data.approvalUrl, 'FR29 tạo giao dịch PayPal');
        const pay1 = r.data.payment._id;
        r = await buyer('POST', `/payments/paypal/${pay1}/confirm`, { action: 'cancel' });
        check(r.data.order.paymentStatus === 'failed', 'FR29 huỷ PayPal -> đơn chưa thanh toán');
        check((await buyer('POST', `/payments/paypal/${pay1}/confirm`, { action: 'approve' })).status === 409, 'FR29 xác nhận lại giao dịch đã xử lý -> 409');
        const pay2 = (await buyer('POST', '/payments/paypal', { orderId: ppOrder._id })).data.payment._id;
        r = await buyer('POST', `/payments/paypal/${pay2}/confirm`, { action: 'approve' });
        check(r.data.payment.status === 'completed' && r.data.payment.transactionId && r.data.order.paymentStatus === 'paid', 'FR29 thanh toán lại PayPal thành công');
        check((await buyer('POST', '/payments/paypal', { orderId: ppOrder._id })).status === 409, 'Đơn đã thanh toán -> 409');

        const { c: buyer2 } = await login('buyer2@ebay.local');
        check((await buyer2('GET', `/orders/${codOrder._id}`)).status === 403, 'FR37 xem đơn người khác -> 403');
        check((await buyer2('GET', `/payments/${pay2}`)).status === 403, 'Xem giao dịch người khác -> 403');

        // Hai người cùng mua sản phẩm chỉ còn 2 cái, mỗi người 2 cái
        await buyer('POST', '/cart', { productId: lowStock._id, quantity: 2 });
        await buyer2('POST', '/cart', { productId: lowStock._id, quantity: 2 });
        const addr2 = (await buyer2('GET', '/addresses')).data[0]._id;
        const results = await Promise.all([
            buyer('POST', '/orders', { addressId, paymentMethod: 'COD' }),
            buyer2('POST', '/orders', { addressId: addr2, paymentMethod: 'COD' }),
        ]);
        const successCount = results.filter((x) => x.status === 201).length;
        const stockAfter = (await guest('GET', `/products/${lowStock._id}`)).data.stock;
        check(successCount === 1 && stockAfter === 0, `NFR10 mua đồng thời: 1 đơn thành công, tồn kho = ${stockAfter} (không âm)`);

        section('TV5 - Order history & Return');
        r = await buyer('GET', '/orders/my-orders');
        check(r.status === 200 && r.data.counts.all >= 7 && r.data.items[0].orderCode, 'FR32 lịch sử đơn hàng');
        r = await buyer('GET', '/orders/my-orders?status=completed');
        check(r.data.items.every((o) => o.status === 'completed'), 'FR34 lọc theo trạng thái');
        const completed = r.data.items;
        const recent = completed.find((o) => Date.now() - new Date(o.createdAt) < 10 * 86400000);
        const old = completed.find((o) => o._id !== recent._id);
        check((await buyer('POST', '/returns', { orderId: codOrder._id, reason: 'damaged' })).status === 400, 'FR35 đơn chưa hoàn thành -> 400');
        check((await buyer('POST', '/returns', { orderId: old._id, reason: 'damaged' })).status === 400, 'FR35 quá 30 ngày -> 400');
        check((await buyer2('POST', '/returns', { orderId: recent._id, reason: 'damaged' })).status === 403, 'FR37 hoàn trả đơn người khác -> 403');
        r = await buyer('POST', '/returns', { orderId: recent._id, reason: 'damaged', description: 'Vỡ hộp' });
        check(r.status === 201 && r.data.status === 'pending', 'FR35 gửi yêu cầu hoàn trả');
        const returnId = r.data._id;
        check((await buyer('POST', '/returns', { orderId: recent._id, reason: 'damaged' })).status === 409, 'FR35 gửi trùng -> 409');
        r = await buyer('GET', '/returns');
        check(r.data.items.length === 2, 'FR36 danh sách hoàn trả');
        check((await buyer('GET', `/returns/${returnId}`)).data.items.length > 0, 'FR36 chi tiết hoàn trả');
        check((await buyer2('GET', `/returns/${returnId}`)).status === 403, 'FR37 xem hoàn trả người khác -> 403');

        section('TV6 - Review & Notification');
        const recentDetail = (await buyer('GET', `/orders/${recent._id}`)).data;
        const boughtId = recentDetail.items[0].productId;
        check((await buyer('POST', '/reviews', { productId: lowStock._id, rating: 5 })).status === 403, 'FR38 chưa nhận hàng -> không được đánh giá (403)');
        check((await buyer('POST', '/reviews', { productId: boughtId, rating: 0 })).status === 400, 'FR39 số sao sai -> 400');
        r = await buyer('POST', '/reviews', { productId: boughtId, rating: 4, comment: 'Tốt' });
        check(r.status === 201, 'FR38-FR40 gửi đánh giá');
        const reviewId = r.data._id;
        check((await buyer('POST', '/reviews', { productId: boughtId, rating: 5 })).status === 409, 'Đánh giá trùng -> 409');
        r = await buyer('GET', `/products/${boughtId}/reviews`);
        check(r.data.summary.total === 1 && r.data.myReview, 'FR41 hiển thị đánh giá + myReview');
        check((await guest('GET', `/products/${boughtId}`)).data.avgRating === 4, 'Điểm trung bình sản phẩm được cập nhật');
        check((await buyer2('DELETE', `/reviews/${reviewId}`)).status === 403, 'Xoá đánh giá người khác -> 403');
        check((await buyer('PUT', `/reviews/${reviewId}`, { rating: 2 })).status === 200, 'Sửa đánh giá');
        check((await buyer('DELETE', `/reviews/${reviewId}`)).status === 200, 'Xoá đánh giá');

        r = await buyer('GET', '/notifications');
        check(r.data.items.some((n) => n.type === 'order') && r.data.unreadCount > 0, 'FR45 thông báo đơn hàng / khuyến mãi');
        const nId = r.data.items[0]._id;
        check((await buyer('PATCH', `/notifications/${nId}/read`)).data.isRead === true, 'FR46 đánh dấu đã đọc');
        check((await buyer2('PATCH', `/notifications/${nId}/read`)).status === 404, 'Thông báo người khác -> 404');
        await buyer('PATCH', '/notifications/read-all');
        check((await buyer('GET', '/notifications')).data.unreadCount === 0, 'FR46 đánh dấu tất cả đã đọc');

        section('Mở rộng - Wishlist & Auction');
        r = await buyer('GET', '/wishlist');
        check(r.status === 200 && r.data.items.length >= 2, 'Wishlist lấy danh sách đã lưu');
        r = await buyer('POST', '/wishlist', { productId: products[1]._id });
        check(r.status === 201 && r.data.items.some((p) => p._id === products[1]._id), 'Wishlist thêm sản phẩm');
        r = await buyer('DELETE', `/wishlist/${products[1]._id}`);
        check(r.status === 200 && !r.data.items.some((p) => p._id === products[1]._id), 'Wishlist xoá sản phẩm');

        r = await guest('GET', '/auctions?onlyLive=true');
        check(r.status === 200 && r.data.items.length === 4, 'Auction danh sách phiên đấu giá đang diễn ra');
        const auctionItem = r.data.items.find((p) => p.title.includes('G-Shock')) || r.data.items[0];
        r = await guest('GET', `/auctions/${auctionItem._id}/bids`);
        check(r.status === 200 && r.data.items.length >= 2, 'Auction lịch sử đặt giá');
        check((await buyer('POST', `/auctions/${auctionItem._id}/bids`, { bidAmount: auctionItem.currentBid })).status === 400, 'Auction giá thấp hơn/bằng giá hiện tại -> 400');
        // Test Proxy Auto-bid: buyer2 đang giữ maxBid = 85 trên G-Shock -> buyer đặt 75 bị auto-outbid lên 76
        r = await buyer('POST', `/auctions/${auctionItem._id}/bids`, { bidAmount: 75, autoBid: true });
        check(r.status === 201 && r.data.outbidImmediately === true && r.data.currentBid === 76, 'Auction Proxy Auto-bid giữ ngôi đầu cho người có maxBid cao hơn');
        // Đặt vượt trần 85 với autoBid=true -> chỉ nhảy lên 86 ($85 + $1)
        r = await buyer('POST', `/auctions/${auctionItem._id}/bids`, { bidAmount: 100, autoBid: true });
        check(r.status === 201 && r.data.currentBid === 86, 'Auction đặt giá tự động vượt trần -> chỉ trả đúng 86');
        r = await buyer('GET', '/auctions/my-bids');
        check(r.status === 200 && r.data.items.some((b) => b.product._id === auctionItem._id && b.isLeading), 'Auction danh sách đấu giá của tôi');

        // Chốt thanh toán sản phẩm thắng đấu giá (Wilson Basketball)
        const wonRow = r.data.items.find((b) => b.resultStatus === 'won');
        check(!!wonRow, 'Auction có phiên đã thắng chờ thanh toán');
        r = await buyer('POST', '/orders/preview', { auctionProductId: wonRow.product._id });
        check(r.status === 200 && r.data.subtotal === wonRow.currentBid, 'Auction preview đúng giá thắng đấu giá');
        r = await buyer('POST', '/orders', { addressId, paymentMethod: 'COD', auctionProductId: wonRow.product._id });
        check(r.status === 201 && r.data.subtotal === wonRow.currentBid, 'Auction chốt đơn thắng đấu giá thành công');

        section('Mở rộng - Best Offer (Trả giá)');
        const iphone = products.find((p) => p.title.includes('iPhone 14'));
        r = await buyer('POST', '/offers', { productId: iphone._id, offerPrice: 300, quantity: 1 });
        check(r.status === 201 && r.data.status === 'declined', 'Best Offer giá quá thấp -> bị từ chối');
        r = await buyer('POST', '/offers', { productId: iphone._id, offerPrice: 550, quantity: 1 });
        check(r.status === 201 && r.data.status === 'accepted', 'Best Offer đạt ngưỡng tự động -> được chấp nhận');
        const acceptedOfferId = r.data._id;
        r = await buyer('POST', '/orders', { addressId, paymentMethod: 'COD', offerId: acceptedOfferId });
        check(r.status === 201 && r.data.subtotal === 550, 'Best Offer thanh toán đúng giá đã chốt');
        r = await buyer('GET', '/offers/my-offers');
        check(r.status === 200 && r.data.items.some((o) => o._id === acceptedOfferId && o.status === 'ordered'), 'Best Offer lịch sử trả giá của tôi');
    } finally {
        server.close();
        await mongoose.connection.db.dropDatabase();
        await mongoose.disconnect();
    }

    console.log(`\nKẾT QUẢ: ${passed} passed, ${failed} failed`);
    process.exit(failed ? 1 : 0);
};

run().catch((err) => {
    console.error(err);
    process.exit(1);
});
