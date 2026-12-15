/**
 * PHẦN CHUNG - Điểm khởi động server
 *
 * - Mặc định chạy HTTP (dev).
 * - NFR04 (SSL): nếu .env có SSL_KEY_PATH + SSL_CERT_PATH -> chạy HTTPS (theo Slot 11 - HTTPS & Secure communication).
 *   Tạo chứng chỉ tự ký: xem README mục "Chạy HTTPS".
 */
require('dotenv').config();
const fs = require('fs');
const http = require('http');
const https = require('https');
const connectDB = require('./config/db');
const logger = require('./utils/logger');
const app = require('./app');

if (!process.env.JWT_SECRET) {
    logger.error('Thiếu JWT_SECRET trong file .env (copy từ .env.example)');
    process.exit(1);
}

const PORT = process.env.PORT || 9999;

const createServer = () => {
    const { SSL_KEY_PATH, SSL_CERT_PATH } = process.env;
    if (SSL_KEY_PATH && SSL_CERT_PATH && fs.existsSync(SSL_KEY_PATH) && fs.existsSync(SSL_CERT_PATH)) {
        const options = { key: fs.readFileSync(SSL_KEY_PATH), cert: fs.readFileSync(SSL_CERT_PATH) };
        return { server: https.createServer(options, app), protocol: 'https' };
    }
    return { server: http.createServer(app), protocol: 'http' };
};

connectDB().then(() => {
    const { server, protocol } = createServer();
    server.listen(PORT, () => logger.info(`Server running on ${protocol}://localhost:${PORT}`));
});

// Lỗi không bắt được -> ghi log để debug thay vì chết im lặng
process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled Promise Rejection', { reason: reason instanceof Error ? reason.stack : String(reason) });
});
