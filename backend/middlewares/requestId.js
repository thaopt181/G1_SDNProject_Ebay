/**
 * PHẦN CHUNG - NFR08 (Logging)
 * Gắn cho mỗi request một mã requestId (trả về header X-Request-Id và có trong log + response lỗi).
 * Khi người dùng báo lỗi, chỉ cần requestId là tìm ra đúng dòng log trong logs/*.log.
 */
const crypto = require('crypto');

const requestId = (req, res, next) => {
    req.id = req.headers['x-request-id'] || crypto.randomUUID();
    res.setHeader('X-Request-Id', req.id);
    next();
};

module.exports = requestId;
