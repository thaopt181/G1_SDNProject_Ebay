/**
 * PHẦN CHUNG - Kiểm tra tham số :id trên URL có đúng định dạng ObjectId không.
 * Sai -> trả 400 ngay (lỗi client), tránh để Mongoose ném CastError.
 *
 * Dùng: router.get('/:id', validateObjectId('id'), controller)
 */
const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

const validateObjectId = (...paramNames) => (req, res, next) => {
    for (const name of paramNames) {
        if (!mongoose.isValidObjectId(req.params[name])) {
            return next(new AppError(400, `Tham số ${name} không hợp lệ`));
        }
    }
    next();
};

module.exports = validateObjectId;
