const express = require('express');
const router = express.Router();
const {
  getOverview,
  getTodayRides,
  getEarnings,
  updateOnlineStatus,
  getVehicleInfo,
  getRatings,
  updateRideStatus,
  approveRide,
  startRide,
  completeRide,
  cancelRide,
  getRideDetails,
  getRideStats,
  requestPayout,
  getPayouts,
  getPayoutDetails,
  cancelPayout,
  getAvailableBalance,
  updateAvailability,
  getAvailability,
} = require('../controllers/chauffeurDashboardController');
const { protect } = require('../controllers/chauffeurController');

// All routes require authentication
router.use(protect);

// Dashboard routes
router.get('/overview', getOverview);
router.get('/today-rides', getTodayRides);
router.get('/earnings', getEarnings);
router.put('/online-status', updateOnlineStatus);
router.get('/vehicle', getVehicleInfo);
router.get('/ratings', getRatings);
router.get('/ride-stats', getRideStats);

// Ride management routes
router.get('/rides/:id', getRideDetails);
router.put('/rides/:id/status', updateRideStatus);
router.put('/rides/:id/approve', approveRide);
router.put('/rides/:id/start', startRide);
router.put('/rides/:id/complete', completeRide);
router.put('/rides/:id/cancel', cancelRide);

// Payout routes
router.post('/payouts/request', requestPayout);
router.get('/payouts/available-balance', getAvailableBalance);
router.get('/payouts/:id', getPayoutDetails);
router.get('/payouts', getPayouts);
router.put('/payouts/:id/cancel', cancelPayout);

// Availability routes
router.get('/availability', getAvailability);
router.put('/availability', updateAvailability);

module.exports = router;