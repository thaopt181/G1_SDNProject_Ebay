/**
 * Routes /api/products (công khai, không cần đăng nhập)
 *  - TV2 (Hà): danh sách, tìm kiếm, chi tiết
 *  - TV6 (Thảo): đánh giá của sản phẩm
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validateObjectId = require('../middlewares/validateObjectId');
const productController = require('../controllers/productController');
const reviewController = require('../controllers/reviewController');
const { optionalAuth } = require('../middlewares/auth');

const router = express.Router();

// LƯU Ý thứ tự: '/search' phải đặt TRƯỚC '/:id', nếu không Express hiểu "search" là một :id
router.get('/', asyncHandler(productController.getProducts)); // FR08 - FR13
router.get('/search', asyncHandler(productController.searchProducts)); // FR10
router.get('/:id', validateObjectId('id'), asyncHandler(productController.getProductById)); // FR14
router.get('/:id/reviews', validateObjectId('id'), optionalAuth, asyncHandler(reviewController.getProductReviews)); // TV2 FR15 / TV6 FR41

module.exports = router;
