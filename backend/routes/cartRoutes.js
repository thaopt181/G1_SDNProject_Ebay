/**
 * THÀNH VIÊN 3 - HOÀNG MINH | Routes /api/cart (cần đăng nhập)
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../middlewares/auth');
const validateObjectId = require('../middlewares/validateObjectId');
const cartController = require('../controllers/cartController');

const router = express.Router();
router.use(verifyToken);

router.get('/', asyncHandler(cartController.getCart)); // FR19
router.post('/', asyncHandler(cartController.addToCart)); // FR16
router.post('/sync', asyncHandler(cartController.syncCart)); // FR20
router.put('/:itemId', validateObjectId('itemId'), asyncHandler(cartController.updateCartItem)); // FR17
router.delete('/:itemId', validateObjectId('itemId'), asyncHandler(cartController.removeCartItem)); // FR18
router.delete('/', asyncHandler(cartController.clearCart));

module.exports = router;
