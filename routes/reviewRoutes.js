const express = require('express');
const reviewController = require('../controllers/reviewController');
const { protect, restrictTo } = require('../middleware/auth');

const router = express.Router({ mergeParams: true });

// Internal route — called by Tour Service to fetch reviews for a tour (no auth needed)
router.get('/internal', reviewController.getAllReviews);

router.use(protect);

router.route('/')
  .get(reviewController.getAllReviews)
  .post(restrictTo('user'), reviewController.setTourUserIds, reviewController.createReview);

router.route('/:id')
  .get(reviewController.getReview)
  .patch(restrictTo('user', 'admin'), reviewController.updateReview)
  .delete(restrictTo('user', 'admin'), reviewController.deleteReview);

module.exports = router;
