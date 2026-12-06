import mongoose from 'mongoose';
import { Destination, Package, Review, SavedDestination } from '../models/index.js';
import { getPublicStats as fetchPublicStats } from '../services/statsService.js';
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
  rating: { avgRating: -1, reviewCount: -1 },
  budget_asc: { avgBudgetPerDay: 1 },
  budget_desc: { avgBudgetPerDay: -1 },
  newest: { createdAt: -1 },
  name: { name: 1 },
};

export const listDestinations = asyncHandler(async (req, res) => {
  const { q, state, region, category, season, maxBudget, sort, status } = req.query;
  const filter = { status: status && req.user?.role === 'admin' ? status : 'active' };

  if (q?.trim()) {
    const regex = buildSearchRegex(q);
    filter.$or = [{ name: regex }, { state: regex }, { shortDescription: regex }];
  }
  if (state) filter.state = new RegExp(`^${String(state).trim()}$`, 'i');
  if (region) filter.region = region;
  if (category) filter.categories = category;
  if (season) filter.bestSeason = season;
  if (maxBudget !== undefined && maxBudget !== '') filter.avgBudgetPerDay = { $lte: Number(maxBudget) };

  const { page, limit, skip } = getPagination(req.query, 12);
  const [destinations, total] = await Promise.all([
    Destination.find(filter).sort(SORT_MAP[sort] || { isFeatured: -1, avgRating: -1, name: 1 }).skip(skip).limit(limit),
    Destination.countDocuments(filter),
  ]);

  sendSuccess(res, 200, 'Destinations fetched', { destinations }, buildPageMeta(page, limit, total));
});

export const getFeaturedDestinations = asyncHandler(async (_req, res) => {
  const destinations = await Destination.find({ status: 'active', isFeatured: true }).sort({ avgRating: -1, name: 1 }).limit(6);
  sendSuccess(res, 200, 'Featured destinations fetched', { destinations });
});

export const getPublicStats = asyncHandler(async (_req, res) => {
  const stats = await fetchPublicStats();
  sendSuccess(res, 200, 'Public stats fetched', stats);
});

export const getDestinationDetail = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = mongoose.Types.ObjectId.isValid(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug.toLowerCase() };
  const destination = await Destination.findOne(query);
  if (!destination) throw new ApiError(404, 'Destination not found');

  const packages = await Package.find({ destinationId: destination._id, status: 'published' })
    .populate('providerId', 'name providerProfile.businessName providerProfile.verificationStatus')
    .sort({ avgRating: -1, pricePerPerson: 1 });

  sendSuccess(res, 200, 'Destination details fetched', { destination, packages });
});

export const createDestination = asyncHandler(async (req, res) => {
  const slug = slugify(req.body.slug || req.body.name);
  if (await Destination.exists({ $or: [{ name: req.body.name.trim() }, { slug }] })) {
    throw new ApiError(409, 'Destination with this name or slug already exists');
  }
  const destination = await Destination.create({ ...req.body, name: req.body.name.trim(), slug, state: req.body.state.trim() });
  sendSuccess(res, 201, 'Destination created', { destination });
});

export const updateDestination = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'destination id');
  const destination = await Destination.findById(req.params.id);
  if (!destination) throw new ApiError(404, 'Destination not found');
  const updates = { ...req.body };
  if (updates.name) updates.name = updates.name.trim();
  if (updates.slug) updates.slug = slugify(updates.slug);
  Object.assign(destination, updates);
  await destination.save();
  sendSuccess(res, 200, 'Destination updated', { destination });
});

export const deleteDestination = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'destination id');
  const destination = await Destination.findById(req.params.id);
  if (!destination) throw new ApiError(404, 'Destination not found');
  if (await Package.exists({ destinationId: destination._id })) {
    throw new ApiError(409, 'Cannot delete destination while linked packages exist');
  }
  await destination.deleteOne();
  sendSuccess(res, 200, 'Destination deleted', null);
});

export const listDestinationReviews = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'destination id');
  const { page, limit, skip } = getPagination(req.query, 10);
  const filter = { destinationId: req.params.id, isHidden: false };
  const [reviews, total] = await Promise.all([
    Review.find(filter).populate('userId', 'name avatarUrl').populate('packageId', 'title type').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Review.countDocuments(filter),
  ]);
  sendSuccess(res, 200, 'Destination reviews fetched', { reviews }, buildPageMeta(page, limit, total));
});

export const listSavedDestinations = asyncHandler(async (req, res) => {
  const saved = await SavedDestination.find({ userId: req.user._id }).populate('destinationId').sort({ createdAt: -1 });
  sendSuccess(res, 200, 'Saved destinations fetched', { saved });
});

export const saveDestination = asyncHandler(async (req, res) => {
  const { destinationId } = req.params;
  if (!(await Destination.exists({ _id: destinationId }))) throw new ApiError(404, 'Destination not found');
  if (await SavedDestination.exists({ userId: req.user._id, destinationId })) {
    throw new ApiError(409, 'Destination is already saved');
  }
  const saved = await SavedDestination.create({ userId: req.user._id, destinationId });
  await saved.populate('destinationId');
  sendSuccess(res, 201, 'Destination saved', { saved });
});

export const unsaveDestination = asyncHandler(async (req, res) => {
  const deleted = await SavedDestination.findOneAndDelete({ userId: req.user._id, destinationId: req.params.destinationId });
  if (!deleted) throw new ApiError(404, 'Saved destination not found');
  sendSuccess(res, 200, 'Destination removed from saved list', null);
});
