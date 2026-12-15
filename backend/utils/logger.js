/**
 * PHẦN CHUNG - NFR08 (Logging) - phụ trách chính: Thành viên 1 + cả nhóm
 *
 * Logger đơn giản, không cần thư viện ngoài:
 *  - In ra console (để dev xem nhanh)
 *  - Ghi file logs/app.log   : mọi log (dạng JSON, mỗi dòng 1 log -> dễ grep / đưa vào công cụ phân tích)
 *  - Ghi file logs/error.log : chỉ log mức error (lỗi server 5xx)
 *  - logs/access.log         : log từng HTTP request (morgan ghi vào, xem app.js)
 */
const fs = require('fs');
const path = require('path');

const LOG_DIR = path.join(__dirname, '..', 'logs');
if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });

const appStream = fs.createWriteStream(path.join(LOG_DIR, 'app.log'), { flags: 'a' });
const errorStream = fs.createWriteStream(path.join(LOG_DIR, 'error.log'), { flags: 'a' });
const accessStream = fs.createWriteStream(path.join(LOG_DIR, 'access.log'), { flags: 'a' });

const write = (level, message, meta = {}) => {
    const entry = { time: new Date().toISOString(), level, message, ...meta };
    const line = JSON.stringify(entry);

    // Console: error -> console.error, warn -> console.warn, còn lại console.log
    if (process.env.NODE_ENV !== 'test') {
        const printer = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
        printer(`[${entry.time}] ${level.toUpperCase()} ${message}`, Object.keys(meta).length ? meta : '');
    }

    appStream.write(line + '\n');
    if (level === 'error') errorStream.write(line + '\n');
};

module.exports = {
    info: (message, meta) => write('info', message, meta),
    warn: (message, meta) => write('warn', message, meta),
    error: (message, meta) => write('error', message, meta),
    accessStream,
};
