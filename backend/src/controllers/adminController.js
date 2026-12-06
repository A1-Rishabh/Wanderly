import { Booking, Package, Review, User } from '../models/index.js';
import { createNotification, transitionBookingStatus } from '../services/bookingService.js';
import { getAdminStats as fetchAdminStats } from '../services/statsService.js';
import { recalculateRatingsForTargets } from './bookingController.js';
import ApiError, {
  assertValidId,
  asyncHandler,
  buildPageMeta,
  buildSearchRegex,
  getPagination,
  sendSuccess,
} from '../utils/helpers.js';

export const getAdminStats = asyncHandler(async (_req, res) => {
  sendSuccess(res, 200, 'Admin stats fetched', await fetchAdminStats());
});

export const listAdminUsers = asyncHandler(async (req, res) => {
  const { role, isActive, verificationStatus, q } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (isActive === 'true' || isActive === 'false') filter.isActive = isActive === 'true';
  if (verificationStatus) filter['providerProfile.verificationStatus'] = verificationStatus;
  if (q?.trim()) {
    const regex = buildSearchRegex(q);
    filter.$or = [{ name: regex }, { email: regex }, { 'providerProfile.businessName': regex }];
  }

  const { page, limit, skip } = getPagination(req.query, 15);
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  sendSuccess(res, 200, 'Users fetched', { users }, buildPageMeta(page, limit, total));
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'user id');
  if (req.params.id === req.user._id.toString() && req.body.isActive === false) {
    throw new ApiError(400, 'You cannot deactivate your own admin account');
  }
  const user = await User.findByIdAndUpdate(req.params.id, { $set: { isActive: req.body.isActive } }, { new: true });
  if (!user) throw new ApiError(404, 'User not found');
  sendSuccess(res, 200, `User ${user.isActive ? 'activated' : 'deactivated'}`, { user });
});

export const verifyProvider = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'provider id');
  const user = await User.findById(req.params.id);
  if (!user || user.role !== 'provider') throw new ApiError(404, 'Provider not found');
  user.providerProfile.verificationStatus = req.body.verificationStatus;
  await user.save();

  if (req.body.verificationStatus === 'approved') {
    await createNotification({
      userId: user._id,
      type: 'provider_approved',
      message: 'Congratulations! Your provider account has been approved. You can now publish packages.',
      link: '/provider/packages',
      entityId: user._id,
    });
  }
  sendSuccess(res, 200, `Provider verification set to ${req.body.verificationStatus}`, { user });
});

export const deleteUser = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'user id');
  if (req.params.id === req.user._id.toString()) throw new ApiError(400, 'Admin cannot delete self');
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  sendSuccess(res, 200, 'User deleted', null);
});

export const listAdminBookings = asyncHandler(async (req, res) => {
  const { status, q } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (q?.trim()) {
    const regex = buildSearchRegex(q);
    filter.$or = [{ bookingRef: regex }, { 'contact.email': regex }];
  }

  const { page, limit, skip } = getPagination(req.query, 15);
  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('userId', 'name email')
      .populate('providerId', 'name providerProfile.businessName')
      .populate('packageId', 'title type')
      .populate('destinationId', 'name state')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);
  sendSuccess(res, 200, 'Admin bookings fetched', { bookings }, buildPageMeta(page, limit, total));
});

export const overrideBookingStatus = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'booking id');
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found');
  const updated = await transitionBookingStatus({
    booking,
    targetStatus: req.body.status,
    actor: req.user,
    reason: req.body.reason || `Admin updated status to ${req.body.status}`,
  });
  sendSuccess(res, 200, `Booking status updated to ${updated.status}`, { booking: updated });
});

export const listAdminPackages = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.type) filter.type = req.query.type;
  const { page, limit, skip } = getPagination(req.query, 15);
  const [packages, total] = await Promise.all([
    Package.find(filter).populate('destinationId', 'name state').populate('providerId', 'name providerProfile.businessName').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Package.countDocuments(filter),
  ]);
  sendSuccess(res, 200, 'Admin packages fetched', { packages }, buildPageMeta(page, limit, total));
});

export const listAdminReviews = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.isHidden === 'true' || req.query.isHidden === 'false') filter.isHidden = req.query.isHidden === 'true';
  const { page, limit, skip } = getPagination(req.query, 15);
  const [reviews, total] = await Promise.all([
    Review.find(filter).populate('userId', 'name email').populate('packageId', 'title').populate('destinationId', 'name').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Review.countDocuments(filter),
  ]);
  sendSuccess(res, 200, 'Admin reviews fetched', { reviews }, buildPageMeta(page, limit, total));
});

export const toggleHideReview = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'review id');
  const review = await Review.findByIdAndUpdate(req.params.id, { $set: { isHidden: req.body.isHidden } }, { new: true });
  if (!review) throw new ApiError(404, 'Review not found');
  await recalculateRatingsForTargets(review.packageId, review.destinationId);
  sendSuccess(res, 200, `Review ${review.isHidden ? 'hidden' : 'visible'}`, { review });
});
