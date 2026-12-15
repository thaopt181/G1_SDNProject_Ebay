/**
 * PHẦN CHUNG (cả nhóm) - Kết nối MongoDB bằng Mongoose
 * Viết theo đúng mẫu config/db.js trong GivenProject của thầy.
 */
const mongoose = require('mongoose');
const logger = require('../utils/logger');

const connectDB = async () => {
    try {
        // maxPoolSize: cho phép nhiều request dùng chung pool kết nối (NFR07 - mở rộng)
        await mongoose.connect(process.env.MONGO_URI, { maxPoolSize: 20 });
        logger.info('MongoDB connected successfully', { uri: process.env.MONGO_URI.replace(/\/\/.*@/, '//***@') });
    } catch (error) {
        logger.error('MongoDB connection failed', { error: error.message });
        process.exit(1);
    }
};

module.exports = connectDB;
