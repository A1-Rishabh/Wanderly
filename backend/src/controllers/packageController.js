import mongoose from 'mongoose';
import { Booking, Destination, Package, Review } from '../models/index.js';
import { isOwnerOrAdmin } from '../middleware/auth.js';
import { getPackageMonthAvailability, normalizeUtcDay } from '../services/bookingService.js';
import { getProviderStats as fetchProviderStats } from '../services/statsService.js';
import ApiError, {
  assertValidId,
  asyncHandler,
  buildPageMeta,
  buildSearchRegex,
  getPagination,
  sendSuccess,
  slugify,
} from '../utils/helpers.js';

const SORT_MAP = {
  price_asc: { pricePerPerson: 1 },
  price_desc: { pricePerPerson: -1 },
  rating: { avgRating: -1, reviewCount: -1 },
  duration_asc: { durationDays: 1 },
  newest: { createdAt: -1 },
};

const makeUniqueSlug = async (title) => {
  const base = slugify(title) || 'package';
  let candidate = base;
  let counter = 1;
  while (await Package.exists({ slug: candidate })) {
    counter += 1;
    candidate = `${base}-${counter}`;
  }
  return candidate;
};

export const listPackages = asyncHandler(async (req, res) => {
  const { q, destinationId, type, minPrice, maxPrice, maxDays, difficulty, sort } = req.query;
  const filter = { status: 'published' };

  if (q?.trim()) {
    const regex = buildSearchRegex(q);
    filter.$or = [{ title: regex }, { description: regex }, { location: regex }];
  }
  if (destinationId && mongoose.Types.ObjectId.isValid(destinationId)) filter.destinationId = destinationId;
  if (type) filter.type = type;
  if (difficulty) filter.difficulty = new RegExp(`^${String(difficulty).trim()}$`, 'i');
  if (maxDays) filter.durationDays = { $lte: Number(maxDays) };
  if (minPrice || maxPrice) {
    filter.pricePerPerson = {};
    if (minPrice) filter.pricePerPerson.$gte = Number(minPrice);
    if (maxPrice) filter.pricePerPerson.$lte = Number(maxPrice);
  }

  const { page, limit, skip } = getPagination(req.query, 12);
  const [packages, total] = await Promise.all([
    Package.find(filter)
      .populate('destinationId', 'name slug state region coverImage')
      .populate('providerId', 'name providerProfile.businessName providerProfile.verificationStatus')
      .sort(SORT_MAP[sort] || { avgRating: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Package.countDocuments(filter),
  ]);

  sendSuccess(res, 200, 'Packages fetched', { packages }, buildPageMeta(page, limit, total));
});

export const listMyPackages = asyncHandler(async (req, res) => {
  const filter = { providerId: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  const { page, limit, skip } = getPagination(req.query, 20);
  const [packages, total] = await Promise.all([
    Package.find(filter).populate('destinationId', 'name slug state').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Package.countDocuments(filter),
  ]);
  sendSuccess(res, 200, 'Provider packages fetched', { packages }, buildPageMeta(page, limit, total));
});

export const getPackageDetail = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'package id');
  const pkg = await Package.findById(req.params.id)
    .populate('destinationId', 'name slug state region coverImage')
    .populate('providerId', 'name bio avatarUrl providerProfile');
  if (!pkg) throw new ApiError(404, 'Package not found');
  if (pkg.status !== 'published' && !isOwnerOrAdmin(pkg, req.user, 'providerId')) {
    throw new ApiError(403, 'This package is not publicly available');
  }
  sendSuccess(res, 200, 'Package details fetched', { package: pkg });
});

export const getPackageAvailability = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'package id');
  const pkg = await Package.findById(req.params.id);
  if (!pkg) throw new ApiError(404, 'Package not found');
  sendSuccess(res, 200, 'Availability fetched', await getPackageMonthAvailability(pkg, req.query.month));
});

export const createPackage = asyncHandler(async (req, res) => {
  if (req.user.providerProfile?.verificationStatus !== 'approved') {
    throw new ApiError(403, 'Your provider account must be approved before creating packages');
  }
  if (!(await Destination.exists({ _id: req.body.destinationId }))) throw new ApiError(404, 'Destination not found');

  const pkg = await Package.create({
    ...req.body,
    providerId: req.user._id,
    slug: await makeUniqueSlug(req.body.title),
    title: req.body.title.trim(),
    availableFrom: normalizeUtcDay(req.body.availableFrom),
    availableTo: normalizeUtcDay(req.body.availableTo),
    blackoutDates: (req.body.blackoutDates || []).map(normalizeUtcDay).filter(Boolean),
  });
  await pkg.populate('destinationId', 'name slug state');
  sendSuccess(res, 201, 'Package created', { package: pkg });
});

export const updatePackage = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'package id');
  const pkg = await Package.findById(req.params.id);
  if (!pkg) throw new ApiError(404, 'Package not found');
  if (!isOwnerOrAdmin(pkg, req.user, 'providerId')) throw new ApiError(403, 'Permission denied');

  const updates = { ...req.body };
  delete updates.providerId;
  delete updates.slug;
  if (
    updates.status === 'published' &&
    req.user.role === 'provider' &&
    req.user.providerProfile?.verificationStatus !== 'approved'
  ) {
    throw new ApiError(403, 'Approved provider verification required to publish packages');
  }
  if (updates.availableFrom) updates.availableFrom = normalizeUtcDay(updates.availableFrom);
  if (updates.availableTo) updates.availableTo = normalizeUtcDay(updates.availableTo);
  if (updates.blackoutDates) updates.blackoutDates = updates.blackoutDates.map(normalizeUtcDay).filter(Boolean);

  Object.assign(pkg, updates);
  await pkg.save();
  await pkg.populate('destinationId', 'name slug state');
  sendSuccess(res, 200, 'Package updated', { package: pkg });
});

export const updatePackageStatus = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'package id');
  const pkg = await Package.findById(req.params.id);
  if (!pkg) throw new ApiError(404, 'Package not found');
  if (!isOwnerOrAdmin(pkg, req.user, 'providerId')) throw new ApiError(403, 'Permission denied');
  if (req.body.status === 'published' && req.user.role === 'provider' && req.user.providerProfile?.verificationStatus !== 'approved') {
    throw new ApiError(403, 'Approved provider verification required to publish packages');
  }
  pkg.status = req.body.status;
  await pkg.save();
  sendSuccess(res, 200, `Package status updated to ${pkg.status}`, { package: pkg });
});

export const deletePackage = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'package id');
  const pkg = await Package.findById(req.params.id);
  if (!pkg) throw new ApiError(404, 'Package not found');
  if (!isOwnerOrAdmin(pkg, req.user, 'providerId')) throw new ApiError(403, 'Permission denied');
  if (await Booking.exists({ packageId: pkg._id, status: { $in: ['Pending', 'Confirmed'] } })) {
    throw new ApiError(409, 'Cannot delete package while active Pending or Confirmed bookings exist');
  }
  await pkg.deleteOne();
  sendSuccess(res, 200, 'Package deleted', null);
});

export const listPackageReviews = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'package id');
  const { page, limit, skip } = getPagination(req.query, 10);
  const filter = { packageId: req.params.id, isHidden: false };
  const [reviews, total] = await Promise.all([
    Review.find(filter).populate('userId', 'name avatarUrl').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Review.countDocuments(filter),
  ]);
  sendSuccess(res, 200, 'Package reviews fetched', { reviews }, buildPageMeta(page, limit, total));
});

export const getProviderStats = asyncHandler(async (req, res) => {
  sendSuccess(res, 200, 'Provider stats fetched', await fetchProviderStats(req.user._id));
});
