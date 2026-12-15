/**
 * THÀNH VIÊN 4 - HIẾU | Routes /api/payments (cần đăng nhập)
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../middlewares/auth');
const validateObjectId = require('../middlewares/validateObjectId');
const paymentController = require('../controllers/paymentController');

const router = express.Router();
router.use(verifyToken);

router.post('/cod', asyncHandler(paymentController.payCOD)); // FR28
router.post('/paypal', asyncHandler(paymentController.createPaypalPayment)); // FR29 - B1
router.post('/paypal/:id/confirm', validateObjectId('id'), asyncHandler(paymentController.confirmPaypalPayment)); // FR29 - B3
router.get('/:id', validateObjectId('id'), asyncHandler(paymentController.getPaymentById));

module.exports = router;
