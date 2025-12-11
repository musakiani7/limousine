const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Chauffeur = require('../models/Chauffeur');

// @desc    Get all reviews for a chauffeur
// @route   GET /api/chauffeur/reviews
// @access  Private (Chauffeur)
exports.getChauffeurReviews = async (req, res) => {
  try {
    const chauffeurId = req.chauffeur.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Get reviews with customer details
    const reviews = await Review.find({ 
      chauffeur: chauffeurId,
      isVisible: true 
    })
      .populate('customer', 'firstName lastName profilePicture')
      .populate('booking', 'bookingReference pickupDate rideType')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalReviews = await Review.countDocuments({ 
      chauffeur: chauffeurId,
      isVisible: true 
    });

    // Calculate statistics
    const stats = await Review.aggregate([
      { 
        $match: { 
          chauffeur: require('mongoose').Types.ObjectId(chauffeurId),
          isVisible: true 
        } 
      },
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' },
          avgProfessionalism: { $avg: '$categories.professionalism' },
          avgPunctuality: { $avg: '$categories.punctuality' },
          avgVehicleCondition: { $avg: '$categories.vehicleCondition' },
          avgCommunication: { $avg: '$categories.communication' },
          avgDrivingSkills: { $avg: '$categories.drivingSkills' },
          totalReviews: { $sum: 1 },
          fiveStars: {
            $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] }
          },
          fourStars: {
            $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] }
          },
          threeStars: {
            $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] }
          },
          twoStars: {
            $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] }
          },
          oneStar: {
            $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] }
          },
        }
      }
    ]);

    res.status(200).json({
      success: true,
      reviews,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalReviews / limit),
        totalReviews,
        hasMore: skip + reviews.length < totalReviews,
      },
      statistics: stats.length > 0 ? {
        avgRating: Math.round(stats[0].avgRating * 10) / 10,
        totalReviews: stats[0].totalReviews,
        categories: {
          professionalism: Math.round(stats[0].avgProfessionalism * 10) / 10,
          punctuality: Math.round(stats[0].avgPunctuality * 10) / 10,
          vehicleCondition: Math.round(stats[0].avgVehicleCondition * 10) / 10,
          communication: Math.round(stats[0].avgCommunication * 10) / 10,
          drivingSkills: Math.round(stats[0].avgDrivingSkills * 10) / 10,
        },
        distribution: {
          fiveStars: stats[0].fiveStars,
          fourStars: stats[0].fourStars,
          threeStars: stats[0].threeStars,
          twoStars: stats[0].twoStars,
          oneStar: stats[0].oneStar,
        }
      } : {
        avgRating: 0,
        totalReviews: 0,
        categories: {
          professionalism: 0,
          punctuality: 0,
          vehicleCondition: 0,
          communication: 0,
          drivingSkills: 0,
        },
        distribution: {
          fiveStars: 0,
          fourStars: 0,
          threeStars: 0,
          twoStars: 0,
          oneStar: 0,
        }
      },
    });
  } catch (error) {
    console.error('Get chauffeur reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching reviews',
      error: error.message,
    });
  }
};

// @desc    Respond to a review
// @route   POST /api/chauffeur/reviews/:reviewId/respond
// @access  Private (Chauffeur)
exports.respondToReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { message } = req.body;
    const chauffeurId = req.chauffeur.id;

    if (!message || message.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Response message is required',
      });
    }

    const review = await Review.findOne({
      _id: reviewId,
      chauffeur: chauffeurId,
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found',
      });
    }

    review.chauffeurResponse = {
      message: message.trim(),
      respondedAt: new Date(),
    };
    review.updatedAt = new Date();

    await review.save();

    res.status(200).json({
      success: true,
      message: 'Response posted successfully',
      review,
    });
  } catch (error) {
    console.error('Respond to review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error posting response',
      error: error.message,
    });
  }
};

// @desc    Get review statistics summary
// @route   GET /api/chauffeur/reviews/statistics
// @access  Private (Chauffeur)
exports.getReviewStatistics = async (req, res) => {
  try {
    const chauffeurId = req.chauffeur.id;

    const stats = await Review.aggregate([
      { 
        $match: { 
          chauffeur: require('mongoose').Types.ObjectId(chauffeurId),
          isVisible: true 
        } 
      },
      {
        $facet: {
          overall: [
            {
              $group: {
                _id: null,
                avgRating: { $avg: '$rating' },
                totalReviews: { $sum: 1 },
              }
            }
          ],
          monthly: [
            {
              $group: {
                _id: {
                  month: { $month: '$createdAt' },
                  year: { $year: '$createdAt' }
                },
                avgRating: { $avg: '$rating' },
                count: { $sum: 1 }
              }
            },
            { $sort: { '_id.year': -1, '_id.month': -1 } },
            { $limit: 6 }
          ],
          recent: [
            { $sort: { createdAt: -1 } },
            { $limit: 5 },
            {
              $lookup: {
                from: 'customers',
                localField: 'customer',
                foreignField: '_id',
                as: 'customerInfo'
              }
            }
          ]
        }
      }
    ]);

    res.status(200).json({
      success: true,
      statistics: stats[0],
    });
  } catch (error) {
    console.error('Get review statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching statistics',
      error: error.message,
    });
  }
};

module.exports = exports;
