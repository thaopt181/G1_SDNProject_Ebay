/**
 * ============================================================================
 * THÀNH VIÊN 2 - HÀ | SẢN PHẨM & TÌM KIẾM (PRODUCT & SEARCH)
 * ----------------------------------------------------------------------------
 * FR08 Danh sách sản phẩm      GET /api/products
 * FR09 Phân trang              ?page=1&limit=12
 * FR10 Tìm theo tên            ?keyword=iphone       (hoặc GET /api/products/search?keyword=iphone)
 * FR11 Lọc theo danh mục       ?category=<categoryId>
 * FR12 Lọc theo giá            ?minPrice=10&maxPrice=500
 * FR13 Sắp xếp                 ?sort=newest | price_asc | price_desc | title_asc | title_desc | rating
 * FR14 Chi tiết sản phẩm       GET /api/products/:id  (ảnh, mô tả, giá, tồn kho, người bán)
 * FR15 Đánh giá sản phẩm       GET /api/products/:id/reviews  (cài đặt chung với TV6 - reviewController)
 *
 * NFR05 (< 1 giây):
 *  - Index trên Product (xem models/Product.js), text index cho tìm kiếm
 *  - .lean() (trả object thuần, nhanh hơn document Mongoose), chỉ select field cần dùng
 *  - Chạy song song query dữ liệu + đếm tổng bằng Promise.all
 *  - Trả meta.tookMs để đo thời gian xử lý khi kiểm thử
 * ============================================================================
 */
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Inventory = require('../models/Inventory');
const AppError = require('../utils/AppError');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');

// FR13 - Các kiểu sắp xếp cho phép (whitelist, không nhận field tuỳ ý từ client)
const SORT_OPTIONS = {
    newest: { createdAt: -1, _id: -1 },
    price_asc: { price: 1, _id: 1 },
    price_desc: { price: -1, _id: 1 },
    title_asc: { title: 1, _id: 1 },
    title_desc: { title: -1, _id: 1 },
    rating: { avgRating: -1, numReviews: -1, _id: 1 },
};

// Chỉ lấy các field cần cho trang danh sách (giảm dữ liệu truyền đi)
const LIST_FIELDS = {
    title: 1,
    price: 1,
    images: { $slice: 1 },
    categoryId: 1,
    avgRating: 1,
    numReviews: 1,
    isAuction: 1,
    auctionEndTime: 1,
    startingPrice: 1,
    currentBid: 1,
    buyItNowPrice: 1,
    bidCount: 1,
    allowBestOffer: 1,
    createdAt: 1,
};

// Escape ký tự đặc biệt khi dùng keyword làm regex (tránh lỗi / ReDoS)
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Gắn số lượng tồn kho (từ collection Inventory) vào danh sách sản phẩm
const attachStock = async (products) => {
    const inventories = await Inventory.find({ productId: { $in: products.map((p) => p._id) } })
        .select('productId quantity')
        .lean();
    const stockMap = new Map(inventories.map((inv) => [String(inv.productId), inv.quantity]));
    return products.map((p) => ({ ...p, stock: stockMap.get(String(p._id)) ?? 0 }));
};

// FR11, FR12 - Tạo điều kiện lọc từ query string
const buildFilter = (query) => {
    const filter = { status: 'active' }; // chỉ hiện sản phẩm đang bán

    if (query.category) {
        if (!mongoose.isValidObjectId(query.category)) throw new AppError(400, 'Danh mục không hợp lệ');
        filter.categoryId = new mongoose.Types.ObjectId(String(query.category));
    }
    if (query.auction === 'true') {
        filter.isAuction = true;
    }

    const min = query.minPrice !== undefined && query.minPrice !== '' ? Number(query.minPrice) : undefined;
    const max = query.maxPrice !== undefined && query.maxPrice !== '' ? Number(query.maxPrice) : undefined;
    if ((min !== undefined && (Number.isNaN(min) || min < 0)) || (max !== undefined && (Number.isNaN(max) || max < 0))) {
        throw new AppError(400, 'Khoảng giá không hợp lệ');
    }
    if (min !== undefined && max !== undefined && min > max) throw new AppError(400, 'Giá từ phải nhỏ hơn hoặc bằng giá đến');
    if (min !== undefined || max !== undefined) {
        filter.price = {};
        if (min !== undefined) filter.price.$gte = min;
        if (max !== undefined) filter.price.$lte = max;
    }
    return filter;
};

/**
 * Hàm dùng chung cho GET /api/products và GET /api/products/search
 * Tìm kiếm (FR10) theo 2 bước:
 *   1. $text search (dùng text index -> rất nhanh, xếp theo độ liên quan) - khớp theo TỪ, vd "iphone"
 *   2. Nếu không ra kết quả -> fallback regex không phân biệt hoa thường - khớp MỘT PHẦN tên, vd "ipho"
 */
const listProductsCore = async (req, res, { requireKeyword = false } = {}) => {
    const startedAt = Date.now();
    const keyword = String(req.query.keyword || req.query.q || '').trim().slice(0, 100);
    if (requireKeyword && !keyword) throw new AppError(400, 'Vui lòng nhập từ khoá tìm kiếm');

    const { page, limit, skip } = getPagination(req.query, 12, 48); // FR09
    const baseFilter = buildFilter(req.query);
    const sortKey = SORT_OPTIONS[req.query.sort] ? req.query.sort : null;

    let filter = baseFilter;
    let sort = SORT_OPTIONS[sortKey || 'newest'];
    let projection = LIST_FIELDS;
    let total;
    let searchMode = 'none';

    if (keyword) {
        const textFilter = { ...baseFilter, $text: { $search: keyword } };
        const textTotal = await Product.countDocuments(textFilter);
        if (textTotal > 0) {
            filter = textFilter;
            total = textTotal;
            searchMode = 'text';
            projection = { ...LIST_FIELDS, score: { $meta: 'textScore' } };
            if (!sortKey) sort = { score: { $meta: 'textScore' } }; // không chọn sắp xếp -> theo độ liên quan
        } else {
            filter = { ...baseFilter, title: { $regex: escapeRegex(keyword), $options: 'i' } };
            searchMode = 'regex';
        }
    }

    const [products, count] = await Promise.all([
        Product.find(filter, projection).sort(sort).skip(skip).limit(limit).populate('categoryId', 'name').lean(),
        total !== undefined ? total : Product.countDocuments(filter),
    ]);

    const items = await attachStock(products);

    res.json({
        success: true,
        data: {
            items,
            pagination: buildPaginationMeta(page, limit, count),
            filters: {
                keyword,
                category: req.query.category || '',
                minPrice: req.query.minPrice || '',
                maxPrice: req.query.maxPrice || '',
                sort: sortKey || '',
            },
        },
        meta: { searchMode, tookMs: Date.now() - startedAt },
    });
};

// FR08 - FR13
exports.getProducts = (req, res) => listProductsCore(req, res);

// FR10 - API tìm kiếm riêng (bắt buộc có keyword)
exports.searchProducts = (req, res) => listProductsCore(req, res, { requireKeyword: true });

/**
 * FR14 - Chi tiết sản phẩm: ảnh, tên, giá, mô tả, tồn kho, danh mục, thông tin người bán
 * Đánh giá (FR15) lấy riêng qua GET /api/products/:id/reviews (có phân trang)
 */
exports.getProductById = async (req, res) => {
    const startedAt = Date.now();
    const product = await Product.findOne({ _id: req.params.id, status: 'active' })
        .select('-maxBidAmount -autoAcceptPrice -minOfferPrice')
        .populate('categoryId', 'name')
        .populate('sellerId', 'username fullName avatarURL createdAt')
        .lean();
    if (!product) throw new AppError(404, 'Không tìm thấy sản phẩm');

    const [inventory, sellerProductCount] = await Promise.all([
        Inventory.findOne({ productId: product._id }).select('quantity').lean(),
        Product.countDocuments({ sellerId: product.sellerId?._id, status: 'active' }),
    ]);

    const { sellerId: seller, ...rest } = product; // đổi tên sellerId (đã populate) thành seller cho dễ đọc
    res.json({
        success: true,
        data: {
            ...rest,
            stock: inventory ? inventory.quantity : 0,
            seller: seller ? { ...seller, totalProducts: sellerProductCount } : null,
        },
        meta: { tookMs: Date.now() - startedAt },
    });
};
