import { Destination, ItineraryItem, Trip } from '../models/index.js';
import { normalizeUtcDay } from '../services/bookingService.js';
import ApiError, { assertValidId, asyncHandler, sendSuccess } from '../utils/helpers.js';

const findOwnedTrip = async (id, userId) => {
  assertValidId(id, 'trip id');
  const trip = await Trip.findById(id);
  if (!trip) throw new ApiError(404, 'Trip not found');
  if (trip.userId.toString() !== userId.toString()) throw new ApiError(403, 'You do not own this trip');
  return trip;
};

const groupByDay = (items) => {
  const grouped = {};
  for (const item of items) {
    grouped[item.dayNumber] = grouped[item.dayNumber] || [];
    grouped[item.dayNumber].push(item);
  }
  return Object.keys(grouped)
    .map(Number)
    .sort((a, b) => a - b)
    .map((dayNumber) => ({ dayNumber, items: grouped[dayNumber] }));
};

export const listMyTrips = asyncHandler(async (req, res) => {
  const filter = { userId: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  const trips = await Trip.find(filter)
    .populate('destinationId', 'name slug state region coverImage avgBudgetPerDay')
    .populate('packageId', 'title slug type durationDays durationNights pricePerPerson images')
    .populate('bookingId', 'bookingRef status startDate endDate')
    .sort({ startDate: 1, createdAt: -1 });
  sendSuccess(res, 200, 'Trips fetched', { trips });
});

export const createTrip = asyncHandler(async (req, res) => {
  if (!(await Destination.exists({ _id: req.body.destinationId }))) throw new ApiError(404, 'Destination not found');
  const trip = await Trip.create({
    userId: req.user._id,
    destinationId: req.body.destinationId,
    title: req.body.title.trim(),
    startDate: normalizeUtcDay(req.body.startDate),
    endDate: normalizeUtcDay(req.body.endDate),
    travellers: { adults: Number(req.body.travellers?.adults || 1), children: Number(req.body.travellers?.children || 0) },
    notes: req.body.notes?.trim() || '',
    status: req.body.status || 'planned',
  });
  await trip.populate('destinationId', 'name slug state region coverImage avgBudgetPerDay');
  sendSuccess(res, 201, 'Trip created', { trip });
});

export const getTripDetail = asyncHandler(async (req, res) => {
  const trip = await findOwnedTrip(req.params.id, req.user._id);
  await trip.populate([
    { path: 'destinationId', select: 'name slug state region coverImage avgBudgetPerDay' },
    { path: 'packageId', select: 'title slug type durationDays durationNights pricePerPerson images' },
    { path: 'bookingId', select: 'bookingRef status startDate endDate price' },
  ]);
  const itinerary = await ItineraryItem.find({ tripId: trip._id }).sort({ dayNumber: 1, order: 1, createdAt: 1 });
  sendSuccess(res, 200, 'Trip details fetched', { trip, itinerary });
});

export const updateTrip = asyncHandler(async (req, res) => {
  const trip = await findOwnedTrip(req.params.id, req.user._id);
  const updates = { ...req.body };
  delete updates.userId;
  delete updates.bookingId;
  delete updates.packageId;
  if (updates.startDate) updates.startDate = normalizeUtcDay(updates.startDate);
  if (updates.endDate) updates.endDate = normalizeUtcDay(updates.endDate);
  if (updates.title) updates.title = updates.title.trim();
  Object.assign(trip, updates);
  await trip.save();
  await trip.populate([
    { path: 'destinationId', select: 'name slug state region coverImage avgBudgetPerDay' },
    { path: 'packageId', select: 'title slug type durationDays durationNights pricePerPerson images' },
    { path: 'bookingId', select: 'bookingRef status startDate endDate' },
  ]);
  sendSuccess(res, 200, 'Trip updated', { trip });
});

export const deleteTrip = asyncHandler(async (req, res) => {
  const trip = await findOwnedTrip(req.params.id, req.user._id);
  await ItineraryItem.deleteMany({ tripId: trip._id });
  await trip.deleteOne();
  sendSuccess(res, 200, 'Trip and itinerary deleted', null);
});

export const getItinerary = asyncHandler(async (req, res) => {
  const trip = await findOwnedTrip(req.params.tripId, req.user._id);
  const items = await ItineraryItem.find({ tripId: trip._id }).sort({ dayNumber: 1, order: 1, createdAt: 1 });
  sendSuccess(res, 200, 'Itinerary fetched', { days: groupByDay(items), items });
});

export const addItineraryItem = asyncHandler(async (req, res) => {
  const trip = await findOwnedTrip(req.params.tripId, req.user._id);
  const dayNumber = Number(req.body.dayNumber);
  let order = req.body.order !== undefined ? Number(req.body.order) : null;
  if (order === null) {
    const last = await ItineraryItem.findOne({ tripId: trip._id, dayNumber }).sort({ order: -1 });
    order = last ? last.order + 1 : 1;
  }

  const item = await ItineraryItem.create({
    tripId: trip._id,
    userId: req.user._id,
    dayNumber,
    order,
    title: req.body.title.trim(),
    location: req.body.location?.trim() || '',
    notes: req.body.notes?.trim() || '',
    time: req.body.time?.trim() || undefined,
    category: req.body.category || 'other',
    estimatedCost: req.body.estimatedCost !== undefined && req.body.estimatedCost !== '' ? Number(req.body.estimatedCost) : undefined,
  });
  sendSuccess(res, 201, 'Activity added to itinerary', { item });
});

export const updateItineraryItem = asyncHandler(async (req, res) => {
  const trip = await findOwnedTrip(req.params.tripId, req.user._id);
  assertValidId(req.params.itemId, 'itemId');
  const item = await ItineraryItem.findOne({ _id: req.params.itemId, tripId: trip._id });
  if (!item) throw new ApiError(404, 'Itinerary item not found');

  for (const field of ['dayNumber', 'order', 'title', 'location', 'notes', 'time', 'category', 'estimatedCost']) {
    if (req.body[field] === undefined) continue;
    if (field === 'estimatedCost' && (req.body[field] === '' || req.body[field] === null)) item.estimatedCost = undefined;
    else if (field === 'time' && req.body[field] === '') item.time = undefined;
    else item[field] = req.body[field];
  }
  await item.save();
  sendSuccess(res, 200, 'Activity updated', { item });
});

export const deleteItineraryItem = asyncHandler(async (req, res) => {
  const trip = await findOwnedTrip(req.params.tripId, req.user._id);
  assertValidId(req.params.itemId, 'itemId');
  const deleted = await ItineraryItem.findOneAndDelete({ _id: req.params.itemId, tripId: trip._id });
  if (!deleted) throw new ApiError(404, 'Itinerary item not found');
  sendSuccess(res, 200, 'Activity removed from itinerary', null);
});
