import { Router } from 'express';
import { authorize, optionalProtect, protect, validate } from '../middleware/auth.js';
import * as v from '../validators/index.js';
import * as auth from '../controllers/authController.js';
import * as dest from '../controllers/destinationController.js';
import * as pkg from '../controllers/packageController.js';
import * as trip from '../controllers/tripController.js';
import * as booking from '../controllers/bookingController.js';
import * as admin from '../controllers/adminController.js';

const router = Router();

// Auth & User Profile
router.post('/auth/register', validate(v.validateRegister), auth.register);
router.post('/auth/login', validate(v.validateLogin), auth.login);
router.post('/auth/logout', protect, auth.logout);
router.get('/auth/me', protect, auth.getMe);
router.patch('/auth/change-password', protect, validate(v.validateChangePassword), auth.changePassword);

router.get('/users/me', protect, auth.getProfile);
router.patch('/users/me', protect, validate(v.validateUpdateProfile), auth.updateProfile);
router.get('/users/me/travellers', protect, authorize('traveller'), auth.listSavedTravellers);
router.post('/users/me/travellers', protect, authorize('traveller'), validate(v.validateSavedTraveller), auth.addSavedTraveller);
router.put('/users/me/travellers/:id', protect, authorize('traveller'), validate(v.validateSavedTraveller), auth.updateSavedTraveller);
router.delete('/users/me/travellers/:id', protect, authorize('traveller'), auth.deleteSavedTraveller);

// Notifications
router.get('/notifications', protect, auth.listNotifications);
router.patch('/notifications/read-all', protect, auth.markAllNotificationsRead);
router.patch('/notifications/:id/read', protect, auth.markNotificationRead);

// Public Stats, Destinations & Saved Places
router.get('/stats', dest.getPublicStats);
router.get('/destinations', optionalProtect, dest.listDestinations);
router.get('/destinations/featured', dest.getFeaturedDestinations);
router.get('/destinations/:id/reviews', dest.listDestinationReviews);
router.get('/destinations/:idOrSlug', dest.getDestinationDetail);
router.post('/destinations', protect, authorize('admin'), validate(v.validateDestinationPayload), dest.createDestination);
router.put('/destinations/:id', protect, authorize('admin'), validate(v.validateDestinationPayload), dest.updateDestination);
router.delete('/destinations/:id', protect, authorize('admin'), dest.deleteDestination);

router.get('/saved', protect, authorize('traveller'), dest.listSavedDestinations);
router.post('/saved/:destinationId', protect, authorize('traveller'), validate(v.validateSavedDestinationParam), dest.saveDestination);
router.delete('/saved/:destinationId', protect, authorize('traveller'), validate(v.validateSavedDestinationParam), dest.unsaveDestination);

// Packages & Provider Stats
router.get('/packages', pkg.listPackages);
router.get('/packages/mine', protect, authorize('provider'), pkg.listMyPackages);
router.get('/packages/:id/availability', pkg.getPackageAvailability);
router.get('/packages/:id/reviews', pkg.listPackageReviews);
router.get('/packages/:id', optionalProtect, pkg.getPackageDetail);
router.post('/packages', protect, authorize('provider'), validate(v.validatePackagePayload), pkg.createPackage);
router.put('/packages/:id', protect, authorize('provider', 'admin'), validate(v.validatePackagePayload), pkg.updatePackage);
router.patch('/packages/:id/status', protect, authorize('provider', 'admin'), validate(v.validatePackageStatus), pkg.updatePackageStatus);
router.delete('/packages/:id', protect, authorize('provider', 'admin'), pkg.deletePackage);
router.get('/provider/stats', protect, authorize('provider'), pkg.getProviderStats);

// Trips & Itinerary
router.get('/trips', protect, authorize('traveller'), trip.listMyTrips);
router.post('/trips', protect, authorize('traveller'), validate(v.validateTripPayload), trip.createTrip);
router.get('/trips/:id', protect, authorize('traveller'), trip.getTripDetail);
router.put('/trips/:id', protect, authorize('traveller'), validate(v.validateTripPayload), trip.updateTrip);
router.delete('/trips/:id', protect, authorize('traveller'), trip.deleteTrip);
router.get('/trips/:tripId/itinerary', protect, authorize('traveller'), trip.getItinerary);
router.post('/trips/:tripId/itinerary', protect, authorize('traveller'), validate(v.validateItineraryPayload), trip.addItineraryItem);
router.put('/trips/:tripId/itinerary/:itemId', protect, authorize('traveller'), validate(v.validateItineraryPayload), trip.updateItineraryItem);
router.delete('/trips/:tripId/itinerary/:itemId', protect, authorize('traveller'), trip.deleteItineraryItem);

// Bookings & Reviews
router.post('/bookings/quote', protect, authorize('traveller'), validate(v.validateQuotePayload), booking.quoteBooking);
router.post('/bookings', protect, authorize('traveller'), validate(v.validateCreateBookingPayload), booking.createBooking);
router.get('/bookings/mine', protect, authorize('traveller'), booking.listMyBookings);
router.get('/bookings/provider', protect, authorize('provider'), booking.listProviderBookings);
router.get('/bookings/:id', protect, booking.getBookingDetail);
router.patch('/bookings/:id/cancel', protect, authorize('traveller'), booking.cancelBooking);
router.patch('/bookings/:id/confirm', protect, authorize('provider', 'admin'), booking.confirmBooking);
router.patch('/bookings/:id/reject', protect, authorize('provider', 'admin'), validate(v.validateRejectBookingPayload), booking.rejectBooking);
router.patch('/bookings/:id/complete', protect, authorize('provider', 'admin'), booking.completeBooking);

router.get('/reviews/mine', protect, authorize('traveller'), booking.listMyReviews);
router.post('/reviews', protect, authorize('traveller'), validate(v.validateCreateReview), booking.createReview);
router.put('/reviews/:id', protect, authorize('traveller'), validate(v.validateUpdateReview), booking.updateReview);
router.delete('/reviews/:id', protect, authorize('traveller', 'admin'), booking.deleteReview);

// Admin
router.get('/admin/stats', protect, authorize('admin'), admin.getAdminStats);
router.get('/admin/users', protect, authorize('admin'), admin.listAdminUsers);
router.patch('/admin/users/:id/status', protect, authorize('admin'), validate(v.validateUserStatusUpdate), admin.updateUserStatus);
router.patch('/admin/providers/:id/verification', protect, authorize('admin'), validate(v.validateProviderVerification), admin.verifyProvider);
router.delete('/admin/users/:id', protect, authorize('admin'), admin.deleteUser);
router.get('/admin/bookings', protect, authorize('admin'), admin.listAdminBookings);
router.patch('/admin/bookings/:id/status', protect, authorize('admin'), validate(v.validateAdminBookingStatus), admin.overrideBookingStatus);
router.get('/admin/packages', protect, authorize('admin'), admin.listAdminPackages);
router.get('/admin/reviews', protect, authorize('admin'), admin.listAdminReviews);
router.patch('/admin/reviews/:id/hide', protect, authorize('admin'), validate(v.validateReviewHide), admin.toggleHideReview);

export default router;
