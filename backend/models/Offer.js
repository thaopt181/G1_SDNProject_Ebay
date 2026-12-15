/**
 * Model Offer - Đề nghị trả giá (Best Offer) từ người mua
 */
const mongoose = require('mongoose');

const OFFER_STATUS = ['pending', 'accepted', 'countered', 'declined', 'cancelled', 'expired', 'ordered'];

const offerSchema = new mongoose.Schema(
    {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        quantity: { type: Number, default: 1, min: 1, max: 99 },
        offerPrice: { type: Number, required: true, min: 0.01 },
        counterPrice: { type: Number, min: 0.01, default: null },
        message: { type: String, trim: true, maxlength: 300, default: '' },
        sellerReply: { type: String, trim: true, maxlength: 300, default: '' },
        status: { type: String, enum: OFFER_STATUS, default: 'pending' },
        attemptNumber: { type: Number, default: 1, min: 1 },
        // Buyer offer: 24 giờ. Seller counteroffer: controller đổi thành 96 giờ.
        expiresAt: { type: Date, default: () => new Date(Date.now() + 24 * 60 * 60 * 1000) },
        orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    },
    { timestamps: true }
);

offerSchema.index({ buyerId: 1, createdAt: -1 });
offerSchema.index({ buyerId: 1, productId: 1 });

const Offer = mongoose.model('Offer', offerSchema, 'offers');
Offer.OFFER_STATUS = OFFER_STATUS;

module.exports = Offer;
