const mongoose = require('mongoose');
const axios = require('axios');

const TOUR_SERVICE_URL = process.env.TOUR_SERVICE_URL || 'http://localhost:3002';

const reviewSchema = new mongoose.Schema(
  {
    review: { type: String, required: [true, 'Review cannot be empty'] },
    rating: { type: Number, min: 1, max: 5 },
    createdAt: { type: Date, default: Date.now },
    tour: {
      type: mongoose.Schema.ObjectId,
      ref: 'Tour',
      required: [true, 'Review must belong to a tour'],
    },
    user: {
      type: mongoose.Schema.ObjectId,
      ref: 'User',
      required: [true, 'Review must belong to a user'],
    },
  },
  { toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

reviewSchema.index({ tour: 1, user: 1 }, { unique: true });

reviewSchema.statics.calcAverageRatings = async function (tourId) {
  const stats = await this.aggregate([
    { $match: { tour: tourId } },
    { $group: { _id: '$tour', nRating: { $sum: 1 }, avgRating: { $avg: '$rating' } } },
  ]);

  const payload =
    stats.length > 0
      ? { ratingsQuantity: stats[0].nRating, ratingsAverage: stats[0].avgRating }
      : { ratingsQuantity: 0, ratingsAverage: 4.5 };

  // Call Tour Service internal endpoint to update ratings
  axios
    .patch(`${TOUR_SERVICE_URL}/api/v1/tours/${tourId}/ratings`, payload)
    .catch((err) => console.error('Failed to update tour ratings:', err.message));
};

reviewSchema.post('save', function () {
  this.constructor.calcAverageRatings(this.tour);
});

reviewSchema.pre(/^findOneAnd/, async function (next) {
  this.r = await this.findOne().clone();
  next();
});

reviewSchema.post(/^findOneAnd/, async function () {
  await this.r.constructor.calcAverageRatings(this.r.tour);
});

const Review = mongoose.model('Review', reviewSchema);
module.exports = Review;
