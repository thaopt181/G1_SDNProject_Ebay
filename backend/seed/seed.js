/**
 * PHẦN CHUNG - Script tạo dữ liệu mẫu:  npm run seed
 *
 * CẢNH BÁO: XOÁ TOÀN BỘ dữ liệu trong database MONGO_URI rồi tạo lại.
 * DB không phải local (VD: Atlas dùng chung) phải chạy: npm run seed -- --force
 *
 * Tạo:
 *  - Tài khoản: buyer (đã xác nhận), buyer chưa xác nhận email, 3 seller
 *  - 6 danh mục, 36 sản phẩm + tồn kho (có sản phẩm hết hàng / sắp hết để test)
 *  - Ảnh sản phẩm dạng SVG sinh tự động vào uploads/products (không cần internet)
 *  - Đơn hàng ở đủ trạng thái (chờ xác nhận / đang giao / hoàn thành / đã huỷ) để TV5 test lịch sử + hoàn trả
 *  - Coupon đủ trường hợp (hợp lệ / hết hạn / hết lượt / chưa bắt đầu / theo sản phẩm) để TV6 test
 *  - Đánh giá, thông báo mẫu
 * Vì nhóm Buyer không có chức năng Seller/Admin đổi trạng thái đơn, dữ liệu đơn hàng mẫu được tạo sẵn ở đây.
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Inventory = require('../models/Inventory');
const Cart = require('../models/Cart');
const Address = require('../models/Address');
const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const Payment = require('../models/Payment');
const Coupon = require('../models/Coupon');
const Review = require('../models/Review');
const Notification = require('../models/Notification');
const ReturnRequest = require('../models/ReturnRequest');
const Wishlist = require('../models/Wishlist');
const AuctionBid = require('../models/AuctionBid');
const Offer = require('../models/Offer');
const data = require('./data');
const productImages = require('./productImages');

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n) => new Date(Date.now() - n * DAY);
const round2 = (n) => Math.round(n * 100) / 100;
const PASSWORD = '123456';

// ---------- Sinh ảnh SVG cho sản phẩm ----------
const IMAGE_DIR = path.join(__dirname, '..', 'uploads', 'products');

const escapeXml = (s) => s.replace(/[<>&'"’]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;', '’': '&apos;' })[c]);

const wrapText = (text, maxLen = 18) => {
    const words = text.split(' ');
    const lines = [];
    let line = '';
    words.forEach((w) => {
        if ((line + ' ' + w).trim().length > maxLen) {
            lines.push(line.trim());
            line = w;
        } else line += ' ' + w;
    });
    if (line.trim()) lines.push(line.trim());
    return lines.slice(0, 5);
};

const createProductImage = (fileName, title, color, variant) => {
    const lines = wrapText(title);
    const bg = variant === 0 ? color : '#ffffff';
    const fg = variant === 0 ? '#ffffff' : color;
    const startY = 300 - (lines.length - 1) * 24;
    const textLines = lines
        .map((l, i) => `<text x="300" y="${startY + i * 48}" text-anchor="middle" font-family="Arial, sans-serif" font-size="38" font-weight="700" fill="${fg}">${escapeXml(l)}</text>`)
        .join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
<rect width="600" height="600" fill="${bg}"/><rect x="20" y="20" width="560" height="560" rx="32" fill="none" stroke="${fg}" stroke-width="6" opacity="0.4"/>
${textLines}<text x="300" y="550" text-anchor="middle" font-family="Arial" font-size="22" fill="${fg}" opacity="0.7">${variant === 0 ? 'eBay Clone' : 'Ảnh 2'}</text></svg>`;
    fs.writeFileSync(path.join(IMAGE_DIR, fileName), svg);
    return `/uploads/products/${fileName}`;
};

// ---------- Helper tạo đơn hàng ----------
const createOrder = async ({ buyer, address, lines, status, paymentMethod, daysBefore, coupon }) => {
    const subtotal = round2(lines.reduce((s, l) => s + l.product.price * l.quantity, 0));
    const discount = coupon ? round2((subtotal * coupon.discountPercent) / 100) : 0;
    const shippingFee = subtotal - discount >= 100 ? 0 : 5;
    const orderDate = daysAgo(daysBefore);
    const paid = paymentMethod === 'PAYPAL' ? status !== 'cancelled' : status === 'completed';

    const order = await Order.create({
        buyerId: buyer._id,
        addressId: address._id,
        shippingAddress: {
            fullName: address.fullName,
            phone: address.phone,
            street: address.street,
            city: address.city,
            state: address.state,
            country: address.country,
        },
        orderDate,
        subtotal,
        shippingFee,
        discount,
        totalPrice: round2(subtotal - discount + shippingFee),
        couponId: coupon ? coupon._id : null,
        couponCode: coupon ? coupon.code : null,
        paymentMethod,
        paymentStatus: paid ? 'paid' : 'unpaid',
        status,
        completedAt: status === 'completed' ? daysAgo(daysBefore - 3) : undefined,
        cancelledAt: status === 'cancelled' ? daysAgo(daysBefore - 1) : undefined,
    });
    // Đặt lại createdAt về quá khứ. Mongoose coi createdAt là bất biến -> dùng driver gốc (Model.collection)
    await Order.collection.updateOne({ _id: order._id }, { $set: { createdAt: orderDate, updatedAt: orderDate } });

    await OrderItem.insertMany(
        lines.map((l) => ({
            orderId: order._id,
            productId: l.product._id,
            sellerId: l.product.sellerId,
            title: l.product.title,
            image: l.product.images[0],
            quantity: l.quantity,
            unitPrice: l.product.price,
        }))
    );

    if (status !== 'cancelled' || paymentMethod === 'PAYPAL') {
        await Payment.create({
            orderId: order._id,
            userId: buyer._id,
            amount: order.totalPrice,
            method: paymentMethod,
            status: paid ? 'completed' : status === 'cancelled' ? 'failed' : 'pending',
            transactionId: paymentMethod === 'PAYPAL' && paid ? `PAYPAL-SEED${String(order._id).slice(-10).toUpperCase()}` : null,
            payerEmail: paymentMethod === 'PAYPAL' ? buyer.email : null,
            paidAt: paid ? (paymentMethod === 'PAYPAL' ? orderDate : order.completedAt) : undefined,
        });
    }
    return order;
};

const run = async () => {
    // DB dùng chung (Atlas...) -> bắt buộc thêm --force để tránh lỡ tay xoá dữ liệu của cả nhóm
    const isLocal = /\/\/(localhost|127\.0\.0\.1)[:/]/.test(process.env.MONGO_URI || '');
    if (!isLocal && !process.argv.includes('--force')) {
        console.error('MONGO_URI không phải DB local -> seed sẽ XOÁ dữ liệu của cả nhóm.');
        console.error('Nếu chắc chắn, chạy: npm run seed -- --force');
        process.exit(1);
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected:', process.env.MONGO_URI.replace(/\/\/.*@/, '//***@')); // không in mật khẩu

    // 1. Xoá dữ liệu cũ + đồng bộ index
    const models = [User, Category, Product, Inventory, Cart, Address, Order, OrderItem, Payment, Coupon, Review, Notification, ReturnRequest, Wishlist, AuctionBid, Offer];
    for (const m of models) {
        await m.deleteMany({});
        await m.syncIndexes();
    }
    fs.rmSync(IMAGE_DIR, { recursive: true, force: true });
    fs.mkdirSync(IMAGE_DIR, { recursive: true });

    // 2. Users (password tự hash qua pre-save)
    const mkUser = (u) => new User({ password: PASSWORD, isVerified: true, ...u }).save();
    const buyer = await mkUser({ username: 'buyer_demo', email: 'buyer@ebay.local', fullName: 'Nguyễn Văn Buyer', phone: '0912345678' });
    const buyer2 = await mkUser({ username: 'buyer_two', email: 'buyer2@ebay.local', fullName: 'Trần Thị Hai', phone: '0987654321' });
    const buyer3 = await mkUser({ username: 'buyer_three', email: 'buyer3@ebay.local', fullName: 'Lê Văn Ba' });
    await mkUser({ username: 'not_verified', email: 'unverified@ebay.local', isVerified: false });
    const sellers = [];
    for (const [i, name] of ['TechWorld Store', 'Fashion Hub', 'Happy Home'].entries()) {
        sellers.push(await mkUser({ username: `seller${i + 1}`, email: `seller${i + 1}@ebay.local`, role: 'seller', fullName: name }));
    }

    // 3. Categories
    const categoryDocs = await Category.insertMany(data.categories.map(({ name, description }) => ({ name, description })));
    const catByName = Object.fromEntries(categoryDocs.map((c) => [c.name, c]));
    const colorByName = Object.fromEntries(data.categories.map((c) => [c.name, c.color]));

    // 4. Products + Inventory + ảnh (+ 4 đấu giá đang chạy, 1 đấu giá đã thắng cho buyer, + Best Offer)
    const auctionConfigs = {
        3: { startingPrice: 650, currentBid: 710, maxBidAmount: 760, buyItNowPrice: 899, daysOffset: 3, winner: buyer2, runnerUp: buyer3 },
        8: { startingPrice: 55, currentBid: 68, maxBidAmount: 85, buyItNowPrice: 99, daysOffset: 2, winner: buyer2, runnerUp: buyer3 },
        18: { startingPrice: 45, currentBid: 58, maxBidAmount: 65, buyItNowPrice: 79.99, daysOffset: -1, winner: buyer, runnerUp: buyer2 }, // đã kết thúc -> buyer thắng!
        24: { startingPrice: 280, currentBid: 325, maxBidAmount: 360, buyItNowPrice: 449.99, daysOffset: 4, winner: buyer2, runnerUp: buyer3 },
        29: { startingPrice: 380, currentBid: 415, maxBidAmount: 460, buyItNowPrice: 559, daysOffset: 5, winner: buyer2, runnerUp: buyer3 },
    };
    const bestOfferIndices = new Set([0, 1, 6, 7, 9, 10, 12, 13, 17, 25]);
    const products = [];
    for (const [i, [title, price, catName, description]] of data.products.entries()) {
        const slug = `p${String(i + 1).padStart(2, '0')}`;
        const images = productImages[i] || [0, 1].map((v) => createProductImage(`${slug}-${v + 1}.svg`, title, colorByName[catName], v));
        const auc = auctionConfigs[i];
        const allowBestOffer = !auc && bestOfferIndices.has(i);
        const product = await Product.create({
            title,
            price,
            description,
            images,
            categoryId: catByName[catName]._id,
            sellerId: sellers[i % sellers.length]._id,
            ...(auc
                ? {
                      isAuction: true,
                      startingPrice: auc.startingPrice,
                      currentBid: auc.currentBid,
                      maxBidAmount: auc.maxBidAmount,
                      buyItNowPrice: auc.buyItNowPrice,
                      auctionEndTime: new Date(Date.now() + auc.daysOffset * DAY),
                      highestBidder: auc.winner._id,
                      bidCount: 2,
                  }
                : {}),
            ...(allowBestOffer
                ? {
                      allowBestOffer: true,
                      autoAcceptPrice: round2(price * 0.9),
                      minOfferPrice: round2(price * 0.72),
                  }
                : {}),
        });
        // createdAt giảm dần -> sắp xếp "mới nhất" có ý nghĩa
        await Product.collection.updateOne({ _id: product._id }, { $set: { createdAt: new Date(Date.now() - i * 3600 * 1000) } });
        products.push(product);
    }
    // Tạo lịch sử đặt giá mẫu cho các sản phẩm đấu giá
    for (const idx of Object.keys(auctionConfigs)) {
        const p = products[Number(idx)];
        const cfg = auctionConfigs[idx];
        await AuctionBid.insertMany([
            { productId: p._id, userId: cfg.runnerUp._id, bidAmount: cfg.startingPrice + 10, maxBid: cfg.startingPrice + 10, isAutoBid: false, bidDate: daysAgo(2), isWinning: false, status: 'outbid' },
            { productId: p._id, userId: cfg.winner._id, bidAmount: cfg.currentBid, maxBid: cfg.maxBidAmount, isAutoBid: true, bidDate: daysAgo(1), isWinning: true, status: 'winning' },
        ]);
    }
    // Tạo đề nghị trả giá (Best Offer) mẫu cho buyer chính
    await Offer.insertMany([
        {
            productId: products[1]._id,
            buyerId: buyer._id,
            sellerId: products[1].sellerId,
            quantity: 1,
            offerPrice: 710,
            counterPrice: 737,
            message: 'Shop có thể giảm thêm cho mình lấy trong hôm nay không?',
            sellerReply: 'Người bán đề nghị mức giá $737.00. Bạn có thể đồng ý mua ngay hoặc huỷ để trả giá khác.',
            status: 'countered',
            attemptNumber: 1,
            expiresAt: new Date(Date.now() + 96 * 60 * 60 * 1000),
        },
        {
            productId: products[9]._id,
            buyerId: buyer._id,
            sellerId: products[9].sellerId,
            quantity: 1,
            offerPrice: 290,
            message: 'Mình muốn mua áo này giá $290 nhé.',
            sellerReply: 'Người bán đã chấp nhận mức giá bạn đề xuất. Bạn có thể thanh toán ngay!',
            status: 'accepted',
            attemptNumber: 1,
        },
    ]);
    // Danh sách theo dõi (Wishlist) mẫu cho buyer chính
    await Wishlist.insertMany([
        { userId: buyer._id, productId: products[0]._id },
        { userId: buyer._id, productId: products[8]._id },
    ]);
    // Tồn kho: sản phẩm #3 hết hàng, #6 chỉ còn 2 cái, còn lại 10-50
    await Inventory.insertMany(
        products.map((p, i) => ({ productId: p._id, quantity: i === 2 ? 0 : i === 5 ? 2 : 10 + ((i * 7) % 41) }))
    );

    // 5. Addresses
    const addr1 = await Address.create({ userId: buyer._id, fullName: 'Nguyễn Văn Buyer', phone: '0912345678', street: '8 Tôn Thất Thuyết', city: 'Hà Nội', state: 'Cầu Giấy', country: 'Vietnam', isDefault: true });
    await Address.create({ userId: buyer._id, fullName: 'Nguyễn Văn Buyer (Công ty)', phone: '0912345678', street: 'Lô E2a-7, Đường D1, Khu Công nghệ cao', city: 'TP. Hồ Chí Minh', state: 'Thủ Đức', country: 'Vietnam', isDefault: false });
    const addr2 = await Address.create({ userId: buyer2._id, fullName: 'Trần Thị Hai', phone: '0987654321', street: '12 Lê Lợi', city: 'Đà Nẵng', state: 'Hải Châu', country: 'Vietnam', isDefault: true });
    const addr3 = await Address.create({ userId: buyer3._id, fullName: 'Lê Văn Ba', phone: '0909000111', street: '45 Trần Phú', city: 'Huế', country: 'Vietnam', isDefault: true });

    // 6. Coupons (TV6)
    const now = Date.now();
    const coupons = await Coupon.insertMany([
        { code: 'WELCOME10', description: 'Giảm 10% cho đơn từ $20', discountPercent: 10, minOrderValue: 20, startDate: daysAgo(30), endDate: new Date(now + 90 * DAY), maxUsage: 1000, perUserLimit: 1 },
        { code: 'SAVE20', description: 'Giảm 20% (tối đa $30) cho đơn từ $100', discountPercent: 20, maxDiscountAmount: 30, minOrderValue: 100, startDate: daysAgo(10), endDate: new Date(now + 30 * DAY), maxUsage: 500, perUserLimit: 3 },
        { code: 'IPHONE15', description: 'Giảm 15% khi mua iPhone 14', discountPercent: 15, startDate: daysAgo(5), endDate: new Date(now + 60 * DAY), maxUsage: 50, perUserLimit: 2, productId: products[0]._id },
        { code: 'EXPIRED50', description: 'Mã đã hết hạn (để test)', discountPercent: 50, startDate: daysAgo(60), endDate: daysAgo(1), maxUsage: 100 },
        { code: 'SOLDOUT30', description: 'Mã đã hết lượt (để test)', discountPercent: 30, startDate: daysAgo(10), endDate: new Date(now + 10 * DAY), maxUsage: 10, usedCount: 10 },
        { code: 'TET2027', description: 'Mã Tết - chưa đến ngày sử dụng (để test)', discountPercent: 25, startDate: new Date(now + 20 * DAY), endDate: new Date(now + 50 * DAY), maxUsage: 100 },
    ]);
    const save20 = coupons[1];

    // 7. Orders của buyer demo: đủ trạng thái (TV5)
    const P = (i) => products[i];
    const recentCompleted = await createOrder({ buyer, address: addr1, lines: [{ product: P(4), quantity: 1 }, { product: P(31), quantity: 2 }], status: 'completed', paymentMethod: 'COD', daysBefore: 6 });
    const oldCompleted = await createOrder({ buyer, address: addr1, lines: [{ product: P(6), quantity: 1 }], status: 'completed', paymentMethod: 'PAYPAL', daysBefore: 50 });
    await createOrder({ buyer, address: addr1, lines: [{ product: P(2), quantity: 1 }, { product: P(15), quantity: 1 }], status: 'shipping', paymentMethod: 'PAYPAL', daysBefore: 2, coupon: save20 });
    await createOrder({ buyer, address: addr1, lines: [{ product: P(12), quantity: 1 }], status: 'pending', paymentMethod: 'COD', daysBefore: 1 });
    await createOrder({ buyer, address: addr1, lines: [{ product: P(27), quantity: 3 }], status: 'cancelled', paymentMethod: 'COD', daysBefore: 20 });
    await Coupon.updateOne({ _id: save20._id }, { $inc: { usedCount: 1 } });

    // Yêu cầu hoàn trả cũ (đã được chấp nhận) cho đơn hoàn thành 50 ngày trước
    const rr = await ReturnRequest.create({ orderId: oldCompleted._id, userId: buyer._id, reason: 'not_as_described', description: 'Màu giày không giống hình.', status: 'approved', resolutionNote: 'Người bán đã đồng ý nhận lại hàng.' });
    await ReturnRequest.collection.updateOne({ _id: rr._id }, { $set: { createdAt: daysAgo(45), updatedAt: daysAgo(40) } });

    // 8. Đơn hoàn thành của buyer2, buyer3 + đánh giá (TV6: chỉ người đã mua mới được đánh giá)
    const reviewed = [0, 1, 2, 3, 6, 8, 12, 18, 24, 25, 30, 31];
    const comments = {
        5: ['Sản phẩm tuyệt vời, đúng mô tả!', 'Giao hàng nhanh, đóng gói cẩn thận.', 'Rất đáng tiền, sẽ ủng hộ shop tiếp.'],
        4: ['Hàng tốt, chỉ hơi chậm giao.', 'Chất lượng ổn so với giá.'],
        3: ['Tạm được, không như kỳ vọng lắm.'],
        2: ['Hộp bị móp, sản phẩm có vết xước nhẹ.'],
    };
    for (const [idx, reviewer] of [buyer2, buyer3].entries()) {
        const address = idx === 0 ? addr2 : addr3;
        const lines = reviewed.map((i) => ({ product: P(i), quantity: 1 }));
        const order = await createOrder({ buyer: reviewer, address, lines, status: 'completed', paymentMethod: 'PAYPAL', daysBefore: 15 + idx });
        for (const [k, i] of reviewed.entries()) {
            const rating = [5, 4, 5, 3, 5, 4, 2, 5, 5, 4, 5, 4][(k + idx * 3) % 12];
            const list = comments[rating];
            await Review.create({ productId: P(i)._id, reviewerId: reviewer._id, orderId: order._id, rating, comment: list[(k + idx) % list.length] });
        }
    }
    // Tính lại điểm trung bình cho sản phẩm
    const stats = await Review.aggregate([{ $group: { _id: '$productId', avg: { $avg: '$rating' }, count: { $sum: 1 } } }]);
    for (const s of stats) {
        await Product.updateOne({ _id: s._id }, { avgRating: round2(s.avg), numReviews: s.count });
    }

    // 9. Notifications (TV6)
    await Notification.insertMany([
        { userId: buyer._id, type: 'promotion', title: 'Chào mừng bạn! Giảm 10% đơn đầu tiên', message: 'Nhập mã WELCOME10 khi thanh toán để được giảm 10% cho đơn từ $20.', link: '/' },
        { userId: buyer._id, type: 'promotion', title: 'SAVE20 - Giảm 20% đơn từ $100', message: 'Áp dụng đến hết tháng, giảm tối đa $30.', link: '/' },
        { userId: buyer._id, type: 'order', title: 'Đơn hàng đang được giao', message: 'Đơn hàng của bạn đã được bàn giao cho đơn vị vận chuyển.', link: '/orders', isRead: true },
        { userId: buyer._id, type: 'feedback', title: 'Yêu cầu hoàn trả đã được chấp nhận', message: 'Người bán đã đồng ý nhận lại hàng cho đơn của bạn.', link: '/returns', isRead: true },
    ]);

    console.log('\n===== SEED THÀNH CÔNG =====');
    console.log(`Sản phẩm: ${products.length} | Danh mục: ${categoryDocs.length} | Coupon: ${coupons.length}`);
    console.log('Tài khoản (mật khẩu đều là 123456):');
    console.log('  buyer@ebay.local       - buyer chính, có sẵn địa chỉ + đơn hàng đủ trạng thái');
    console.log('  buyer2@ebay.local      - buyer phụ (đã có đánh giá)');
    console.log('  unverified@ebay.local  - chưa xác nhận email (test FR02)');
    console.log(`Đơn hoàn thành gần đây (test hoàn trả + đánh giá): ${recentCompleted._id}`);
    console.log('Coupon test: WELCOME10, SAVE20, IPHONE15 (hợp lệ) | EXPIRED50, SOLDOUT30, TET2027 (không hợp lệ)');

    await mongoose.disconnect();
};

run().catch(async (err) => {
    console.error('Seed thất bại:', err);
    await mongoose.disconnect();
    process.exit(1);
});
