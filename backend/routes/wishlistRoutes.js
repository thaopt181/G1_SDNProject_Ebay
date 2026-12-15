const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../middlewares/auth');
const wishlistController = require('../controllers/wishlistController');

const router = express.Router();

router.use(verifyToken);
router.get('/', asyncHandler(wishlistController.getWishlist));
router.post('/', asyncHandler(wishlistController.addToWishlist));
router.post('/sync', asyncHandler(wishlistController.syncWishlist));
router.delete('/:productId', asyncHandler(wishlistController.removeFromWishlist));

module.exports = router;
