/**
 * Model AuctionBid - Lịch sử đặt giá đấu giá (tham khảo Ebay_Buyer_V2)
 */
const mongoose = require('mongoose');

const auctionBidSchema = new mongoose.Schema(
    {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        bidAmount: { type: Number, required: true, min: 0 },
        maxBid: { type: Number, min: 0 },
        isAutoBid: { type: Boolean, default: false },
        bidDate: { type: Date, default: Date.now },
        isWinning: { type: Boolean, default: false },
        status: { type: String, enum: ['active', 'outbid', 'winning', 'lost'], default: 'active' },
    },
    { timestamps: true }
);

auctionBidSchema.index({ productId: 1, bidDate: -1 });
auctionBidSchema.index({ userId: 1, bidDate: -1 });
auctionBidSchema.index({ productId: 1, bidAmount: -1 });

module.exports = mongoose.model('AuctionBid', auctionBidSchema, 'auctionbids');
