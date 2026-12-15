const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validateObjectId = require('../middlewares/validateObjectId');
const { verifyToken, optionalAuth } = require('../middlewares/auth');
const auctionController = require('../controllers/auctionController');

const router = express.Router();

router.get('/', asyncHandler(auctionController.getAuctions));
router.get('/my-bids', verifyToken, asyncHandler(auctionController.getMyBids));
router.get('/:productId/bids', validateObjectId('productId'), optionalAuth, asyncHandler(auctionController.getBidsByProduct));
router.post('/:productId/bids', verifyToken, validateObjectId('productId'), asyncHandler(auctionController.placeBid));

module.exports = router;
