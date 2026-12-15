/**
 * THÀNH VIÊN 6 - THẢO | Routes /api/notifications (cần đăng nhập)
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../middlewares/auth');
const validateObjectId = require('../middlewares/validateObjectId');
const notificationController = require('../controllers/notificationController');

const router = express.Router();
router.use(verifyToken);

router.get('/', asyncHandler(notificationController.getNotifications)); // FR45
// '/read-all' đặt TRƯỚC '/:id/read' để không bị hiểu nhầm là :id
router.patch('/read-all', asyncHandler(notificationController.markAllAsRead)); // FR46
router.patch('/:id/read', validateObjectId('id'), asyncHandler(notificationController.markAsRead)); // FR46

module.exports = router;
