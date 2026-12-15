/**
 * THÀNH VIÊN 2 - HÀ | Model Product (FR08 - FR15, NFR05)
 *
 * Schema của thầy: title, description, price, images[], categoryId, sellerId, isAuction, auctionEndTime
 * Thêm:
 *  - status            : chỉ hiển thị sản phẩm 'active' (seller có thể ẩn - phần nhóm Seller)
 *  - avgRating, numReviews: lưu sẵn điểm trung bình -> trang danh sách không phải tính lại (TV6 cập nhật khi có review)
 *
 * Số lượng tồn kho KHÔNG nằm ở đây mà ở model Inventory (đúng schema của thầy).
 */
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true, maxlength: 200 },
        description: { type: String, default: '' },
        price: { type: Number, required: true, min: 0 },
        images: { type: [String], default: [] },
        categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
        sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        isAuction: { type: Boolean, default: false },
        auctionEndTime: { type: Date },
        startingPrice: { type: Number, min: 0 },
        currentBid: { type: Number, min: 0 },
        maxBidAmount: { type: Number, min: 0, select: false }, // Giá trần Proxy Bid (ẩn khỏi client)
        highestBidder: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        buyItNowPrice: { type: Number, min: 0 },
        bidCount: { type: Number, default: 0, min: 0 },
        auctionWinnerOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
        allowBestOffer: { type: Boolean, default: false },
        autoAcceptPrice: { type: Number, min: 0, select: false }, // Ngưỡng tự chấp nhận Best Offer (ẩn khỏi client)
        minOfferPrice: { type: Number, min: 0, select: false }, // Ngưỡng tối thiểu Best Offer (ẩn khỏi client)
        status: { type: String, enum: ['active', 'hidden'], default: 'active' },
        avgRating: { type: Number, default: 0, min: 0, max: 5 },
        numReviews: { type: Number, default: 0, min: 0 },
    },
    { timestamps: true }
);

// ===== NFR05: Index để tìm kiếm / lọc / sắp xếp nhanh (< 1s) =====
productSchema.index({ title: 'text' }); // FR10: tìm theo tên bằng $text
productSchema.index({ status: 1, categoryId: 1, price: 1 }); // FR11 + FR12: lọc danh mục + khoảng giá
productSchema.index({ status: 1, price: 1 }); // FR12 + FR13: lọc / sắp xếp theo giá
productSchema.index({ status: 1, createdAt: -1 }); // FR13: sắp xếp mới nhất
productSchema.index({ status: 1, title: 1 }); // FR13: sắp xếp theo tên
productSchema.index({ status: 1, isAuction: 1, auctionEndTime: 1 }); // Lọc sản phẩm đấu giá
productSchema.index({ sellerId: 1 }); // FR14: đếm sản phẩm của người bán

module.exports = mongoose.model('Product', productSchema, 'products');
