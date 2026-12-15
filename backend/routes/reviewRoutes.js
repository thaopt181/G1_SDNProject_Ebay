/**
 * THÀNH VIÊN 6 - THẢO | Routes /api/reviews (cần đăng nhập)
 * (Danh sách đánh giá của sản phẩm nằm ở GET /api/products/:id/reviews - xem productRoutes.js)
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../middlewares/auth');
const validateObjectId = require('../middlewares/validateObjectId');
const reviewController = require('../controllers/reviewController');

const router = express.Router();
router.use(verifyToken);

router.post('/', asyncHandler(reviewController.createReview)); // FR38 - FR40
router.put('/:id', validateObjectId('id'), asyncHandler(reviewController.updateReview));
router.delete('/:id', validateObjectId('id'), asyncHandler(reviewController.deleteReview));

module.exports = router;
