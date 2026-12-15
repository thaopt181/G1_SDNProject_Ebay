/**
 * THÀNH VIÊN 2 - HÀ | Model Category (FR11 - lọc theo danh mục)
 * Schema của thầy: Category { _id, name }
 */
const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
    {
        name: { type: String, required: true, unique: true, trim: true, maxlength: 100 },
        description: { type: String, default: '' },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Category', categorySchema, 'categories');
