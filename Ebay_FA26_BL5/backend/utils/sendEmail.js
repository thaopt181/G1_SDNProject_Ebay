// utils/sendEmail.js
const nodemailer = require('nodemailer');

/**
 * Send an email via configured SMTP / Gmail credentials.
 * In non-production environments without SMTP credentials configured,
 * logs the email content to the console and returns { delivered: false, mode: 'dev_console' }.
 */
const sendEmail = async ({ to, subject, text, html }) => {
    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = Number(process.env.SMTP_PORT) || 587;
    const smtpUser = process.env.SMTP_USER || process.env.EMAIL_USER;
    const smtpPass = process.env.SMTP_PASS || process.env.EMAIL_PASS;
    const fromAddress = process.env.EMAIL_FROM || smtpUser || 'no-reply@ebay-clone.local';

    const hasSmtpConfig = Boolean(smtpUser && smtpPass);

    if (!hasSmtpConfig) {
        if (process.env.NODE_ENV === 'production') {
            throw new Error('Email service is not configured.');
        }

        console.log('================ [DEV EMAIL PREVIEW] ================');
        console.log(`To: ${to}`);
        console.log(`Subject: ${subject}`);
        console.log(`Body:\n${text}`);
        console.log('=====================================================');

        return { delivered: false, mode: 'dev_console' };
    }

    const transporterConfig = smtpHost
        ? {
            host: smtpHost,
            port: smtpPort,
            secure: process.env.SMTP_SECURE === 'true' || smtpPort === 465,
            auth: {
                user: smtpUser,
                pass: smtpPass,
            },
        }
        : {
            service: 'gmail',
            auth: {
                user: smtpUser,
                pass: smtpPass,
            },
        };

    const transporter = nodemailer.createTransport(transporterConfig);

    const info = await transporter.sendMail({
        from: `"eBay Clone Support" <${fromAddress}>`,
        to,
        subject,
        text,
        html,
    });

    return {
        delivered: true,
        mode: 'smtp',
        messageId: info.messageId,
    };
};

module.exports = sendEmail;
