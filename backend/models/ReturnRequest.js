/**
 * THÀNH VIÊN 5 - BÌNH | Model ReturnRequest (FR35, FR36)
 *
 * Schema của thầy: orderId, userId, reason, status, createdAt
 * Thêm description (mô tả chi tiết), resolutionNote (phản hồi khi xử lý).
 *
 * status (FR36): pending (chờ xử lý) -> approved (chấp nhận) | rejected (từ chối) -> completed (đã hoàn tiền)
 * Việc chuyển trạng thái do Seller/Admin làm (nhóm khác) - nhóm Buyer chỉ gửi và theo dõi.
 */
const mongoose = require('mongoose');

const RETURN_REASONS = ['damaged', 'wrong_item', 'not_as_described', 'missing_parts', 'changed_mind', 'other'];
const RETURN_STATUS = ['pending', 'approved', 'rejected', 'completed'];

const returnRequestSchema = new mongoose.Schema(
    {
        orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        reason: { type: String, enum: RETURN_REASONS, required: true },
        description: { type: String, trim: true, maxlength: 1000, default: '' },
        status: { type: String, enum: RETURN_STATUS, default: 'pending' },
        resolutionNote: { type: String, default: '' },
    },
    { timestamps: true }
);

returnRequestSchema.index({ userId: 1, createdAt: -1 });

const ReturnRequest = mongoose.model('ReturnRequest', returnRequestSchema, 'returnrequests');
ReturnRequest.RETURN_REASONS = RETURN_REASONS;
ReturnRequest.RETURN_STATUS = RETURN_STATUS;

module.exports = ReturnRequest;
