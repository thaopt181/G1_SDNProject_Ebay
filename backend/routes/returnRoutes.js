/**
 * THÀNH VIÊN 5 - BÌNH | Routes /api/returns (cần đăng nhập)
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../middlewares/auth');
const validateObjectId = require('../middlewares/validateObjectId');
const returnController = require('../controllers/returnController');

const router = express.Router();
router.use(verifyToken);

router.post('/', asyncHandler(returnController.createReturn)); // FR35
router.get('/', asyncHandler(returnController.getMyReturns)); // FR36
router.get('/:id', validateObjectId('id'), asyncHandler(returnController.getReturnById)); // FR36, FR37

module.exports = router;
