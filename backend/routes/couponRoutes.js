/**
 * THÀNH VIÊN 6 - THẢO | Routes /api/coupons (cần đăng nhập)
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../middlewares/auth');
const couponController = require('../controllers/couponController');

const router = express.Router();
router.use(verifyToken);

router.post('/validate', asyncHandler(couponController.validateCoupon)); // FR42 - FR44
router.get('/available', asyncHandler(couponController.getAvailableCoupons));

module.exports = router;
