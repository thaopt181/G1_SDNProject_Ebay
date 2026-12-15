/**
 * Routes /api/orders (cần đăng nhập)
 *  - TV4 (Hiếu): xem trước tổng tiền, đặt hàng, chi tiết đơn (xác nhận)
 *  - TV5 (Bình): lịch sử đơn hàng (my-orders), dùng chung chi tiết đơn
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../middlewares/auth');
const validateObjectId = require('../middlewares/validateObjectId');
const orderController = require('../controllers/orderController');
const orderHistoryController = require('../controllers/orderHistoryController');

const router = express.Router();
router.use(verifyToken);

router.post('/preview', asyncHandler(orderController.previewOrder)); // TV4 - FR30
router.post('/', asyncHandler(orderController.createOrder)); // TV4 - FR25, FR26
// Các route cố định ('/my-orders') phải khai báo TRƯỚC '/:id'
router.get('/my-orders', asyncHandler(orderHistoryController.getMyOrders)); // TV5 - FR32, FR34
router.get('/:id', validateObjectId('id'), asyncHandler(orderController.getOrderById)); // TV4 - FR31 / TV5 - FR33, FR37

module.exports = router;
