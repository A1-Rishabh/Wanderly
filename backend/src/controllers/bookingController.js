import { Booking, Destination, Package, Review } from '../models/index.js';
import { isOwnerOrAdmin } from '../middleware/auth.js';
import {
  createBooking as createBookingService,
  createNotification,
  getBookingQuote,
  transitionBookingStatus,
} from '../services/bookingService.js';
import ApiError, {
  assertValidId,
  asyncHandler,
  buildPageMeta,
  getPagination,
  sendSuccess,
} from '../utils/helpers.js';

export const recalculateRatingsForTargets = async (packageId, destinationId) => {
  const [pkgAgg] = await Review.aggregate([
    { $match: { packageId, isHidden: false } },
    { $group: { _id: '$packageId', avgRating: { $avg: '$rating' }, reviewCount: { $sum: 1 } } },
  ]);
  const [destAgg] = await Review.aggregate([
    { $match: { destinationId, isHidden: false } },
    { $group: { _id: '$destinationId', avgRating: { $avg: '$rating' }, reviewCount: { $sum: 1 } } },
  ]);

  await Promise.all([
    Package.findByIdAndUpdate(packageId, { avgRating: pkgAgg ? Number(pkgAgg.avgRating.toFixed(1)) : 0, reviewCount: pkgAgg?.reviewCount || 0 }),
    Destination.findByIdAndUpdate(destinationId, { avgRating: destAgg ? Number(destAgg.avgRating.toFixed(1)) : 0, reviewCount: destAgg?.reviewCount || 0 }),
  ]);
};

export const quoteBooking = asyncHandler(async (req, res) => {
  const quote = await getBookingQuote({ packageId: req.body.packageId, startDate: req.body.startDate, travellerCount: Number(req.body.travellerCount) });
  sendSuccess(res, 200, 'Booking quote calculated', quote);
});

export const createBooking = asyncHandler(async (req, res) => {
  const booking = await createBookingService({ user: req.user, body: req.body });
  await booking.populate([
    { path: 'packageId', select: 'title type durationDays durationNights images' },
    { path: 'destinationId', select: 'name slug state coverImage' },
  ]);
  sendSuccess(res, 201, 'Booking placed in Pending state', { booking });
});

export const listMyBookings = asyncHandler(async (req, res) => {
  const filter = { userId: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  const { page, limit, skip } = getPagination(req.query, 10);

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('packageId', 'title type durationDays durationNights images')
      .populate('destinationId', 'name slug state coverImage')
      .populate('providerId', 'name providerProfile.businessName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  const reviews = await Review.find({ userId: req.user._id, bookingId: { $in: bookings.map((b) => b._id) } });
  const reviewMap = new Map(reviews.map((r) => [r.bookingId.toString(), r]));
  const enriched = bookings.map((b) => ({ ...b.toObject(), review: reviewMap.get(b._id.toString()) || null }));

  sendSuccess(res, 200, 'Bookings fetched', { bookings: enriched }, buildPageMeta(page, limit, total));
});

export const listProviderBookings = asyncHandler(async (req, res) => {
  const filter = { providerId: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  const { page, limit, skip } = getPagination(req.query, 15);
  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('packageId', 'title type durationDays')
      .populate('destinationId', 'name state')
      .populate('userId', 'name email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);
  sendSuccess(res, 200, 'Provider bookings fetched', { bookings }, buildPageMeta(page, limit, total));
});

export const getBookingDetail = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'booking id');
  const booking = await Booking.findById(req.params.id)
    .populate('packageId', 'title type durationDays durationNights images')
    .populate('destinationId', 'name slug state coverImage')
    .populate('providerId', 'name email phone providerProfile.businessName')
    .populate('userId', 'name email phone');
  if (!booking) throw new ApiError(404, 'Booking not found');

  const uid = req.user._id.toString();
  if (req.user.role !== 'admin' && booking.userId._id.toString() !== uid && booking.providerId._id.toString() !== uid) {
    throw new ApiError(403, 'You do not have permission to view this booking');
  }
  sendSuccess(res, 200, 'Booking details fetched', { booking });
});

const getBookingForAction = async (id, user, allowedRoles) => {
  assertValidId(id, 'booking id');
  const booking = await Booking.findById(id);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (user.role === 'admin' && allowedRoles.includes('admin')) return booking;
  if (user.role === 'traveller' && allowedRoles.includes('traveller') && booking.userId.toString() === user._id.toString()) return booking;
  if (user.role === 'provider' && allowedRoles.includes('provider') && booking.providerId.toString() === user._id.toString()) return booking;
  throw new ApiError(403, 'You do not have permission to modify this booking');
};

export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await getBookingForAction(req.params.id, req.user, ['traveller']);
  const updated = await transitionBookingStatus({ booking, targetStatus: 'Cancelled', actor: req.user, reason: req.body?.reason || 'Cancelled by traveller' });
  sendSuccess(res, 200, 'Booking cancelled and refund initiated', { booking: updated });
});

export const confirmBooking = asyncHandler(async (req, res) => {
  const booking = await getBookingForAction(req.params.id, req.user, ['provider', 'admin']);
  const updated = await transitionBookingStatus({ booking, targetStatus: 'Confirmed', actor: req.user, reason: req.body?.reason || 'Confirmed by provider' });
  sendSuccess(res, 200, 'Booking confirmed', { booking: updated });
});

export const rejectBooking = asyncHandler(async (req, res) => {
  const booking = await getBookingForAction(req.params.id, req.user, ['provider', 'admin']);
  const updated = await transitionBookingStatus({ booking, targetStatus: 'Rejected', actor: req.user, reason: req.body.reason });
  sendSuccess(res, 200, 'Booking rejected and refund initiated', { booking: updated });
});

export const completeBooking = asyncHandler(async (req, res) => {
  const booking = await getBookingForAction(req.params.id, req.user, ['provider', 'admin']);
  const updated = await transitionBookingStatus({ booking, targetStatus: 'Completed', actor: req.user, reason: req.body?.reason || 'Trip completed' });
  sendSuccess(res, 200, 'Booking marked Completed', { booking: updated });
});

export const listMyReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ userId: req.user._id }).populate('packageId', 'title type').populate('destinationId', 'name slug').sort({ createdAt: -1 });
  sendSuccess(res, 200, 'My reviews fetched', { reviews });
});

export const createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, title = '', comment = '' } = req.body;
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.userId.toString() !== req.user._id.toString()) throw new ApiError(403, 'Only booking owner can review');
  if (booking.status !== 'Completed') throw new ApiError(409, 'Only Completed bookings can be reviewed');
  if (await Review.exists({ userId: req.user._id, bookingId: booking._id })) throw new ApiError(409, 'Already reviewed this booking');

  const review = await Review.create({ userId: req.user._id, packageId: booking.packageId, destinationId: booking.destinationId, bookingId: booking._id, rating: Number(rating), title: title.trim(), comment: comment.trim() });
  await recalculateRatingsForTargets(booking.packageId, booking.destinationId);
  await createNotification({ userId: booking.providerId, type: 'review_received', message: `${req.user.name} left a ${review.rating}-star review on ${booking.bookingRef}.`, link: '/provider/bookings', entityId: review._id });
  sendSuccess(res, 201, 'Review submitted', { review });
});

export const updateReview = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'review id');
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found');
  if (review.userId.toString() !== req.user._id.toString()) throw new ApiError(403, 'You can only edit your own reviews');
  if (req.body.rating !== undefined) review.rating = Number(req.body.rating);
  if (req.body.title !== undefined) review.title = req.body.title.trim();
  if (req.body.comment !== undefined) review.comment = req.body.comment.trim();
  await review.save();
  await recalculateRatingsForTargets(review.packageId, review.destinationId);
  sendSuccess(res, 200, 'Review updated', { review });
});

export const deleteReview = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'review id');
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found');
  if (!isOwnerOrAdmin(review, req.user, 'userId')) throw new ApiError(403, 'Permission denied');
  const { packageId, destinationId } = review;
  await review.deleteOne();
  await recalculateRatingsForTargets(packageId, destinationId);
  sendSuccess(res, 200, 'Review deleted', null);
});
