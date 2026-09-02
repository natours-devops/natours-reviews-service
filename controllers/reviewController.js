const axios = require('axios');
const Review = require('../models/reviewModel');
const factory = require('./handlerFactory');
const catchAsync = require('../utils/catchAsync');
const APIFeatures = require('../utils/apiFeatures');

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:3001';

exports.setTourUserIds = (req, res, next) => {
  if (!req.body.tour) req.body.tour = req.params.tourId;
  if (!req.body.user) req.body.user = req.user._id;
  next();
};

exports.getAllReviews = catchAsync(async (req, res, next) => {
  let filter = {};
  if (req.params.tourId) filter = { tour: req.params.tourId };
  if (req.query.tour) filter = { tour: req.query.tour };

  const features = new APIFeatures(Review.find(filter), req.query).filter().sort().limitFields().pagination();
  const reviews = await features.query;

  const enriched = await Promise.all(
    reviews.map(async (review) => {
      try {
        const { data } = await axios.get(`${AUTH_SERVICE_URL}/api/v1/users/internal/${review.user}`);
        const { name, photo } = data.data.data;
        return { ...review.toObject(), user: { _id: review.user, name, photo } };
      } catch {
        return review.toObject();
      }
    })
  );

  res.status(200).json({ status: 'success', results: enriched.length, data: { data: enriched } });
});
exports.getReview = factory.getOne(Review);
exports.createReview = factory.createOne(Review);
exports.updateReview = factory.updateOne(Review);
exports.deleteReview = factory.deleteOne(Review);
