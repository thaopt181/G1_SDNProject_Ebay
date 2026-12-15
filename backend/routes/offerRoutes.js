const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validateObjectId = require('../middlewares/validateObjectId');
const { verifyToken } = require('../middlewares/auth');
const offerController = require('../controllers/offerController');

const router = express.Router();

router.use(verifyToken);
router.post('/', asyncHandler(offerController.createOffer));
router.get('/my-offers', asyncHandler(offerController.getMyOffers));
router.get('/:id', validateObjectId('id'), asyncHandler(offerController.getOfferById));
router.patch('/:id/accept-counter', validateObjectId('id'), asyncHandler(offerController.acceptCounterOffer));
router.patch('/:id/counter', validateObjectId('id'), asyncHandler(offerController.counterOffer));
router.patch('/:id/decline-counter', validateObjectId('id'), asyncHandler(offerController.declineCounterOffer));
router.patch('/:id/cancel', validateObjectId('id'), asyncHandler(offerController.cancelOffer));

module.exports = router;
