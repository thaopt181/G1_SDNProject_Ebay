/**
 * THÀNH VIÊN 3 - HOÀNG MINH | Routes /api/addresses (cần đăng nhập)
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../middlewares/auth');
const validateObjectId = require('../middlewares/validateObjectId');
const addressController = require('../controllers/addressController');

const router = express.Router();
router.use(verifyToken);

router.get('/', asyncHandler(addressController.getAddresses));
router.post('/', asyncHandler(addressController.createAddress)); // FR21
router.put('/:id', validateObjectId('id'), asyncHandler(addressController.updateAddress)); // FR22
router.delete('/:id', validateObjectId('id'), asyncHandler(addressController.deleteAddress)); // FR23
router.patch('/:id/default', validateObjectId('id'), asyncHandler(addressController.setDefaultAddress)); // FR24

module.exports = router;
