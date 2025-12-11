const Booking = require('../models/Booking');
const Customer = require('../models/Customer');
const SavedCard = require('../models/SavedCard');
const FavoriteLocation = require('../models/FavoriteLocation');
const PromoCode = require('../models/PromoCode');
const WalletTransaction = require('../models/WalletTransaction');
const Refund = require('../models/Refund');

// @desc    Get dashboard overview
// @route   GET /api/dashboard/overview
// @access  Private
exports.getDashboardOverview = async (req, res) => {
  try {
    const customerId = req.user.id;

    // Fetch customer first to ensure wallet is initialized
    const customer = await Customer.findById(customerId).select('-password');
    
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    // Initialize wallet if it doesn't exist
    if (!customer.wallet) {
      customer.wallet = { balance: 0, currency: 'USD' };
      await customer.save();
    }

    // Fetch bookings data
    const [upcomingRides, rideHistory, totalCompletedRides] = await Promise.all([
      Booking.find({
        customer: customerId,
        status: { $in: ['pending', 'confirmed', 'assigned'] },
        pickupDate: { $gte: new Date() }
      })
        .sort({ pickupDate: 1 })
        .limit(5)
        .populate('chauffeur', 'firstName lastName phone vehicleInfo'),
      
      Booking.find({
        customer: customerId,
        status: { $in: ['completed', 'cancelled'] }
      })
        .sort({ createdAt: -1 })
        .limit(10),
      
      Booking.countDocuments({ customer: customerId, status: 'completed' })
    ]);

    const stats = {
      totalRides: totalCompletedRides,
      upcomingRides: upcomingRides.length,
      walletBalance: customer.wallet.balance || 0,
    };

    console.log('Dashboard stats for customer', customerId, ':', stats);

    res.status(200).json({
      success: true,
      data: {
        stats,
        upcomingRides,
        recentRides: rideHistory.slice(0, 5),
        customer,
      },
    });
  } catch (error) {
    console.error('Dashboard overview error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard data',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get upcoming rides
// @route   GET /api/dashboard/upcoming-rides
// @access  Private
exports.getUpcomingRides = async (req, res) => {
  try {
    const rides = await Booking.find({
      customer: req.user.id,
      status: { $in: ['pending', 'confirmed', 'assigned'] },
      pickupDate: { $gte: new Date() }
    })
      .sort({ pickupDate: 1 })
      .populate('chauffeur', 'firstName lastName phone vehicleInfo');

    res.status(200).json({
      success: true,
      count: rides.length,
      data: rides,
    });
  } catch (error) {
    console.error('Get upcoming rides error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching upcoming rides',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get ride history
// @route   GET /api/dashboard/ride-history
// @access  Private
exports.getRideHistory = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const status = req.query.status; // Optional filter by status

    // Build query
    const query = { customer: req.user.id };
    if (status) {
      query.status = status;
    }

    // Get all bookings for the user with full details for invoicing
    const rides = await Booking.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('chauffeur', 'firstName lastName phone email vehicleInfo')
      .populate('customer', 'firstName lastName email phone')
      .lean(); // Convert to plain JavaScript objects for better performance

    const total = await Booking.countDocuments(query);

    // Generate invoice numbers for completed rides if not already generated
    for (let ride of rides) {
      if (ride.status === 'completed' && !ride.invoiceNumber) {
        ride.invoiceNumber = `INV-${ride.bookingReference}`;
      }
    }

    res.status(200).json({
      success: true,
      count: rides.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: rides,
    });
  } catch (error) {
    console.error('Get ride history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching ride history',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get single ride details for invoice
// @route   GET /api/dashboard/ride/:id
// @access  Private
exports.getRideDetails = async (req, res) => {
  try {
    const ride = await Booking.findOne({
      _id: req.params.id,
      customer: req.user.id // Ensure user can only access their own rides
    })
      .populate('chauffeur', 'firstName lastName phone email vehicleInfo')
      .populate('customer', 'firstName lastName email phone')
      .lean();

    if (!ride) {
      return res.status(404).json({
        success: false,
        message: 'Ride not found'
      });
    }

    // Generate invoice number if completed and not already generated
    if (ride.status === 'completed' && !ride.invoiceNumber) {
      ride.invoiceNumber = `INV-${ride.bookingReference}`;
      
      // Update the database
      await Booking.findByIdAndUpdate(req.params.id, {
        invoiceNumber: ride.invoiceNumber,
        invoiceGeneratedAt: new Date()
      });
    }

    res.status(200).json({
      success: true,
      data: ride
    });
  } catch (error) {
    console.error('Get ride details error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching ride details',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get saved payment methods
// @route   GET /api/dashboard/payment-methods
// @access  Private
exports.getPaymentMethods = async (req, res) => {
  try {
    const cards = await SavedCard.find({ customer: req.user.id }).sort({ isDefault: -1, createdAt: -1 });

    res.status(200).json({
      success: true,
      count: cards.length,
      data: cards,
    });
  } catch (error) {
    console.error('Get payment methods error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching payment methods',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Add payment method
// @route   POST /api/dashboard/payment-methods
// @access  Private
exports.addPaymentMethod = async (req, res) => {
  try {
    const { stripePaymentMethodId, cardBrand, last4, expiryMonth, expiryYear, isDefault } = req.body;

    if (isDefault) {
      await SavedCard.updateMany(
        { customer: req.user.id },
        { isDefault: false }
      );
    }

    const card = await SavedCard.create({
      customer: req.user.id,
      stripePaymentMethodId,
      cardBrand,
      last4,
      expiryMonth,
      expiryYear,
      isDefault: isDefault || false,
    });

    res.status(201).json({
      success: true,
      message: 'Payment method added successfully',
      data: card,
    });
  } catch (error) {
    console.error('Add payment method error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding payment method',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Delete payment method
// @route   DELETE /api/dashboard/payment-methods/:id
// @access  Private
exports.deletePaymentMethod = async (req, res) => {
  try {
    const card = await SavedCard.findOne({
      _id: req.params.id,
      customer: req.user.id
    });

    if (!card) {
      return res.status(404).json({
        success: false,
        message: 'Payment method not found'
      });
    }

    await card.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Payment method deleted successfully',
    });
  } catch (error) {
    console.error('Delete payment method error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting payment method',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get favorite locations
// @route   GET /api/dashboard/favorite-locations
// @access  Private
exports.getFavoriteLocations = async (req, res) => {
  try {
    const locations = await FavoriteLocation.find({ customer: req.user.id }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: locations.length,
      data: locations,
    });
  } catch (error) {
    console.error('Get favorite locations error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching favorite locations',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Add favorite location
// @route   POST /api/dashboard/favorite-locations
// @access  Private
exports.addFavoriteLocation = async (req, res) => {
  try {
    const { country, city } = req.body;

    const location = await FavoriteLocation.create({
      customer: req.user.id,
      country,
      city,
    });

    res.status(201).json({
      success: true,
      message: 'Favorite location added successfully',
      data: location,
    });
  } catch (error) {
    console.error('Add favorite location error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding favorite location',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Delete favorite location
// @route   DELETE /api/dashboard/favorite-locations/:id
// @access  Private
exports.deleteFavoriteLocation = async (req, res) => {
  try {
    const location = await FavoriteLocation.findOne({
      _id: req.params.id,
      customer: req.user.id
    });

    if (!location) {
      return res.status(404).json({
        success: false,
        message: 'Favorite location not found'
      });
    }

    await location.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Favorite location deleted successfully',
    });
  } catch (error) {
    console.error('Delete favorite location error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting favorite location',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get available promo codes
// @route   GET /api/dashboard/promo-codes
// @access  Private
exports.getAvailablePromoCodes = async (req, res) => {
  try {
    const promoCodes = await PromoCode.find({
      isActive: true,
      validFrom: { $lte: new Date() },
      validUntil: { $gte: new Date() },
      $or: [
        { usageLimit: { $exists: false } },
        { $expr: { $lt: ['$usedCount', '$usageLimit'] } }
      ]
    }).select('code description discountType discountValue maxDiscount minAmount validUntil');

    res.status(200).json({
      success: true,
      data: promoCodes
    });
  } catch (error) {
    console.error('Get promo codes error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching promo codes',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Validate promo code
// @route   POST /api/dashboard/validate-promo
// @access  Private
exports.validatePromoCode = async (req, res) => {
  try {
    const { code, amount } = req.body;

    const promo = await PromoCode.findOne({
      code: code.toUpperCase(),
      isActive: true,
      validFrom: { $lte: new Date() },
      validUntil: { $gte: new Date() },
    });

    if (!promo) {
      return res.status(404).json({
        success: false,
        message: 'Invalid or expired promo code'
      });
    }

    if (promo.usageLimit && promo.usedCount >= promo.usageLimit) {
      return res.status(400).json({
        success: false,
        message: 'Promo code usage limit reached'
      });
    }

    if (amount < promo.minAmount) {
      return res.status(400).json({
        success: false,
        message: `Minimum amount of $${promo.minAmount} required`
      });
    }

    let discount = 0;
    if (promo.discountType === 'percentage') {
      discount = (amount * promo.discountValue) / 100;
      if (promo.maxDiscount && discount > promo.maxDiscount) {
        discount = promo.maxDiscount;
      }
    } else {
      discount = promo.discountValue;
    }

    res.status(200).json({
      success: true,
      data: {
        code: promo.code,
        description: promo.description,
        discount: discount.toFixed(2),
        finalAmount: (amount - discount).toFixed(2),
      },
    });
  } catch (error) {
    console.error('Validate promo code error:', error);
    res.status(500).json({
      success: false,
      message: 'Error validating promo code',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Update customer profile
// @route   PUT /api/dashboard/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const { firstName, lastName, phone, preferences, profileImage } = req.body;

    const customer = await Customer.findById(req.user.id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    if (firstName) customer.firstName = firstName;
    if (lastName) customer.lastName = lastName;
    if (phone) customer.phone = phone;
    if (profileImage) customer.profileImage = profileImage;
    if (preferences) {
      customer.preferences = {
        ...customer.preferences,
        ...preferences
      };
    }

    await customer.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: customer,
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating profile',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Change password
// @route   PUT /api/dashboard/change-password
// @access  Private
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Validation
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters'
      });
    }

    // Get customer with password field
    const customer = await Customer.findById(req.user.id).select('+password');

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    // Verify current password
    const isPasswordMatch = await customer.comparePassword(currentPassword);

    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Check if new password is same as current
    const isSamePassword = await customer.comparePassword(newPassword);
    if (isSamePassword) {
      return res.status(400).json({
        success: false,
        message: 'New password must be different from current password'
      });
    }

    // Update password (will be hashed by pre-save middleware)
    customer.password = newPassword;
    await customer.save();

    res.status(200).json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Error changing password',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Add money to wallet
// @route   POST /api/dashboard/wallet/add-money
// @access  Private
exports.addMoneyToWallet = async (req, res) => {
  try {
    const { amount, paymentMethod, referenceId } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid amount'
      });
    }

    const customer = await Customer.findById(req.user.id);
    
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    // Initialize wallet if it doesn't exist
    if (!customer.wallet) {
      customer.wallet = { balance: 0, currency: 'USD' };
    }

    const balanceBefore = customer.wallet.balance;
    const balanceAfter = balanceBefore + amount;

    // Create wallet transaction
    const transaction = await WalletTransaction.create({
      customer: req.user.id,
      type: 'credit',
      amount,
      balanceBefore,
      balanceAfter,
      description: `Added $${amount} to wallet`,
      transactionType: 'add_money',
      paymentMethod: paymentMethod || 'card',
      referenceId,
      status: 'completed'
    });

    // Update customer wallet balance
    customer.wallet.balance = balanceAfter;
    await customer.save();

    res.status(200).json({
      success: true,
      message: 'Money added to wallet successfully',
      data: {
        transaction,
        newBalance: balanceAfter
      }
    });
  } catch (error) {
    console.error('Add money to wallet error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding money to wallet',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get wallet transactions
// @route   GET /api/dashboard/wallet/transactions
// @access  Private
exports.getWalletTransactions = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const transactions = await WalletTransaction.find({ customer: req.user.id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await WalletTransaction.countDocuments({ customer: req.user.id });

    res.status(200).json({
      success: true,
      count: transactions.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: transactions
    });
  } catch (error) {
    console.error('Get wallet transactions error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching wallet transactions',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get wallet balance
// @route   GET /api/dashboard/wallet/balance
// @access  Private
exports.getWalletBalance = async (req, res) => {
  try {
    const customer = await Customer.findById(req.user.id).select('wallet');
    
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    // Initialize wallet if it doesn't exist
    if (!customer.wallet) {
      customer.wallet = { balance: 0, currency: 'USD' };
      await customer.save();
    }

    res.status(200).json({
      success: true,
      data: {
        balance: customer.wallet.balance,
        currency: customer.wallet.currency
      }
    });
  } catch (error) {
    console.error('Get wallet balance error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching wallet balance',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get refunds
// @route   GET /api/dashboard/refunds
// @access  Private
exports.getRefunds = async (req, res) => {
  try {
    const customerId = req.user.id;

    const refunds = await Refund.find({ customer: customerId })
      .populate('booking', 'bookingReference rideType pickupLocation dropoffLocation totalPrice status')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: refunds.length,
      data: refunds
    });
  } catch (error) {
    console.error('Get refunds error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching refunds',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get eligible bookings for refund
// @route   GET /api/dashboard/eligible-refund-bookings
// @access  Private
exports.getEligibleRefundBookings = async (req, res) => {
  try {
    const customerId = req.user.id;

    // Get bookings that are cancelled or completed and don't have a refund yet
    const refundedBookingIds = await Refund.distinct('booking', { customer: customerId });

    const eligibleBookings = await Booking.find({
      customer: customerId,
      status: { $in: ['cancelled', 'completed'] },
      _id: { $nin: refundedBookingIds },
      totalPrice: { $gt: 0 }
    })
      .select('bookingReference rideType pickupLocation dropoffLocation totalPrice pickupDate status')
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({
      success: true,
      count: eligibleBookings.length,
      data: eligibleBookings
    });
  } catch (error) {
    console.error('Get eligible refund bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching eligible bookings',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Request refund
// @route   POST /api/dashboard/request-refund
// @access  Private
exports.requestRefund = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { bookingId, reason, refundMethod, additionalDetails } = req.body;

    // Validate booking
    const booking = await Booking.findOne({
      _id: bookingId,
      customer: customerId
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if booking is eligible for refund
    if (!['cancelled', 'completed'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: 'Only cancelled or completed bookings are eligible for refund'
      });
    }

    // Check if refund already exists
    const existingRefund = await Refund.findOne({
      booking: bookingId,
      customer: customerId
    });

    if (existingRefund) {
      return res.status(400).json({
        success: false,
        message: 'A refund request already exists for this booking'
      });
    }

    // Create refund request
    const refund = await Refund.create({
      customer: customerId,
      booking: bookingId,
      amount: booking.totalPrice,
      reason: reason || 'booking_cancellation',
      refundMethod: refundMethod || 'wallet',
      notes: additionalDetails,
      status: 'pending',
      requestedAt: new Date()
    });

    await refund.populate('booking', 'bookingReference rideType pickupLocation dropoffLocation totalPrice');

    res.status(201).json({
      success: true,
      message: 'Refund request submitted successfully',
      data: refund
    });
  } catch (error) {
    console.error('Request refund error:', error);
    res.status(500).json({
      success: false,
      message: 'Error submitting refund request',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};
