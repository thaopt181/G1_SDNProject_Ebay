/**
 * THÀNH VIÊN 1 - CƯỜNG | Routes /api/users (tất cả cần đăng nhập)
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../middlewares/auth');
const { uploadAvatar } = require('../middlewares/upload');
const userController = require('../controllers/userController');

const router = express.Router();

router.use(verifyToken); // FR07: mọi route bên dưới đều yêu cầu JWT hợp lệ

router.get('/profile', asyncHandler(userController.getProfile)); // FR05
router.put('/profile', uploadAvatar, asyncHandler(userController.updateProfile)); // FR05 (+ upload avatar)
router.put('/change-password', asyncHandler(userController.changePassword)); // FR06

module.exports = router;
