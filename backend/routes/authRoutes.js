/**
 * THÀNH VIÊN 1 - CƯỜNG | Routes /api/auth
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../middlewares/auth');
const { authLimiter } = require('../middlewares/rateLimiter');
const authController = require('../controllers/authController');

const router = express.Router();

router.get('/csrf-token', authController.getCsrfToken); // NFR04
router.post('/register', authLimiter, asyncHandler(authController.register)); // FR01
router.post('/verify-email', asyncHandler(authController.verifyEmail)); // FR02
router.post('/resend-verification', authLimiter, asyncHandler(authController.resendVerification)); // FR02
router.post('/login', authLimiter, asyncHandler(authController.login)); // FR03
router.post('/logout', verifyToken, asyncHandler(authController.logout)); // FR04

module.exports = router;
