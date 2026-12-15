/**
 * THÀNH VIÊN 1 - CƯỜNG | FR02 - Gửi email (xác nhận tài khoản)
 *
 * - Nếu .env có SMTP_HOST (vd Gmail: smtp.gmail.com + App Password) -> gửi email thật bằng nodemailer.
 * - Nếu không cấu hình SMTP (môi trường dev/test) -> KHÔNG gửi, chỉ ghi nội dung + link ra log/console
 *   để cả nhóm vẫn test được luồng xác nhận email mà không cần tài khoản email.
 */
const nodemailer = require('nodemailer');
const logger = require('./logger');

let transporter = null;
if (process.env.SMTP_HOST) {
    transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
}

const isEmailConfigured = () => Boolean(transporter);

/**
 * @returns {Promise<boolean>} true nếu đã gửi email thật
 */
const sendEmail = async ({ to, subject, html, text }) => {
    if (!transporter) {
        logger.info('[DEV EMAIL] SMTP chưa cấu hình - nội dung email:', { to, subject, text });
        return false;
    }
    await transporter.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, html, text });
    logger.info('Email sent', { to, subject });
    return true;
};

module.exports = { sendEmail, isEmailConfigured };
