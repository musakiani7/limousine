const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  getDashboardOverview,
  getUpcomingRides,
  getRideHistory,
  getRideDetails,
  getPaymentMethods,
  addPaymentMethod,
  deletePaymentMethod,
  getFavoriteLocations,
  addFavoriteLocation,
  deleteFavoriteLocation,
  getAvailablePromoCodes,
  validatePromoCode,
  updateProfile,
  changePassword,
  addMoneyToWallet,
  getWalletTransactions,
  getWalletBalance,
  getRefunds,
  getEligibleRefundBookings,
  requestRefund,
} = require('../controllers/dashboardController');

// All routes require authentication
router.use(protect);

// Dashboard overview
router.get('/overview', getDashboardOverview);

// Rides
router.get('/upcoming-rides', getUpcomingRides);
router.get('/ride-history', getRideHistory);
router.get('/ride/:id', getRideDetails);

// Payment methods
router.get('/payment-methods', getPaymentMethods);
router.post('/payment-methods', addPaymentMethod);
router.delete('/payment-methods/:id', deletePaymentMethod);

// Favorite locations
router.get('/favorite-locations', getFavoriteLocations);
router.post('/favorite-locations', addFavoriteLocation);
router.delete('/favorite-locations/:id', deleteFavoriteLocation);

// Promo codes
router.get('/promo-codes', getAvailablePromoCodes);
router.post('/validate-promo', validatePromoCode);

// Wallet
router.post('/wallet/add-money', addMoneyToWallet);
router.get('/wallet/transactions', getWalletTransactions);
router.get('/wallet/balance', getWalletBalance);

// Profile
router.put('/profile', updateProfile);
router.put('/change-password', changePassword);

// Refunds
router.get('/refunds', getRefunds);
router.get('/eligible-refund-bookings', getEligibleRefundBookings);
router.post('/request-refund', requestRefund);

module.exports = router;
