/**
 * THÀNH VIÊN 2 - HÀ | Routes /api/categories
 */
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const categoryController = require('../controllers/categoryController');

const router = express.Router();

router.get('/', asyncHandler(categoryController.getCategories)); // FR11

module.exports = router;
