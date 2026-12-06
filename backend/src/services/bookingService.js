import crypto from 'node:crypto';
import env from '../config/env.js';
import { Availability, Booking, ItineraryItem, Notification, Package, Trip } from '../models/index.js';
import ApiError from '../utils/helpers.js';

export const normalizeUtcDay = (dateInput) => {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

export const addUtcDays = (dateInput, days) => {
  const d = normalizeUtcDay(dateInput);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
};

const toDateKey = (date) => normalizeUtcDay(date)?.toISOString().slice(0, 10);

const PACKAGE_TYPE_CATEGORY = {
  tour: 'sightseeing',
  hotel: 'stay',
  activity: 'activity',
};

const syncPackageItineraryToTrip = async ({ trip, pkg, userId, destinationName = '' }) => {
  const existing = await ItineraryItem.find({ tripId: trip._id }).select('dayNumber order title');
  const seenKeys = new Set(
    existing.map((item) => `${item.dayNumber}:${item.title.trim().toLowerCase()}`)
  );
  const maxOrderByDay = new Map();
  for (const item of existing) {
    maxOrderByDay.set(
      item.dayNumber,
      Math.max(maxOrderByDay.get(item.dayNumber) || 0, item.order || 0)
    );
  }

  const category = PACKAGE_TYPE_CATEGORY[pkg.type] || 'other';
  const rawSteps =
    Array.isArray(pkg.itineraryOutline) && pkg.itineraryOutline.length > 0
      ? pkg.itineraryOutline
      : [{ day: 1, title: pkg.title, description: pkg.description || `${pkg.type} booking` }];

  const toInsert = [];
  for (const step of rawSteps) {
    const dayNumber = Math.max(1, Number(step.day) || 1);
    const title = (step.title || pkg.title).trim();
    const key = `${dayNumber}:${title.toLowerCase()}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    const nextOrder = (maxOrderByDay.get(dayNumber) || 0) + 1;
    maxOrderByDay.set(dayNumber, nextOrder);

    toInsert.push({
      tripId: trip._id,
      userId,
      dayNumber,
      order: nextOrder,
      title,
      location: destinationName,
      notes: (step.description || '').trim(),
      category,
    });
  }

  if (toInsert.length > 0) {
    await ItineraryItem.insertMany(toInsert);
  }
};

export const createNotification = async ({ userId, type, message, link = '', entityId = null }) => {
  if (!userId || !type || !message) return null;
  return Notification.create({ userId, type, message, link, entityId, readAt: null });
};

export const processSimulatedPayment = ({
  method,
  amount,
  upiId = '',
  last4 = '',
  bankName = '',
}) => {
  if (method === 'upi' && typeof upiId === 'string' && upiId.trim().toLowerCase() === 'fail@test') {
    throw new ApiError(
      402,
      'Payment declined. No booking was created and no seats were reserved.'
    );
  }
  const detail =
    method === 'upi'
      ? upiId.trim()
      : method === 'card'
      ? last4
        ? `•••• ${last4.trim()}`
        : 'Card'
      : bankName.trim() || 'Netbanking';

  return {
    method,
    status: 'Paid',
    transactionId: `TXN-${crypto.randomInt(100000, 999999)}`,
    paidAt: new Date(),
    amount,
    detail,
    isTest: true,
  };
};

export const validateDateForPackage = (pkg, rawStartDate, travellerCount) => {
  if (pkg.status !== 'published') throw new ApiError(409, 'Package is not published for booking');
  const startDate = normalizeUtcDay(rawStartDate);
  if (!startDate) throw new ApiError(400, 'Invalid startDate');
  if (startDate < normalizeUtcDay(new Date())) throw new ApiError(409, 'Cannot book a date in the past');

  const from = normalizeUtcDay(pkg.availableFrom);
  const to = normalizeUtcDay(pkg.availableTo);
  if (startDate < from || startDate > to) {
    throw new ApiError(409, 'Selected date is outside package availability window');
  }
  const key = toDateKey(startDate);
  if ((pkg.blackoutDates || []).some((d) => toDateKey(d) === key)) {
    throw new ApiError(409, 'Selected date is a blackout date');
  }
  if (travellerCount < 1 || travellerCount > pkg.capacityPerDate) {
    throw new ApiError(409, `Traveller count must be between 1 and ${pkg.capacityPerDate}`);
  }
  return startDate;
};

export const getSeatsLeft = async (pkg, rawStartDate) => {
  const date = normalizeUtcDay(rawStartDate);
  const doc = await Availability.findOne({ packageId: pkg._id, date });
  const bookedSeats = doc?.bookedSeats || 0;
  return { date, bookedSeats, seatsLeft: Math.max(0, pkg.capacityPerDate - bookedSeats) };
};

export const getPackageMonthAvailability = async (pkg, monthParam) => {
  const now = new Date();
  let year = now.getUTCFullYear();
  let month = now.getUTCMonth() + 1;

  if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) {
    const [y, m] = monthParam.split('-').map(Number);
    if (m >= 1 && m <= 12) {
      year = y;
      month = m;
    }
  }

  const monthStart = new Date(Date.UTC(year, month - 1, 1));
  const monthEnd = new Date(Date.UTC(year, month, 0));
  const records = await Availability.find({
    packageId: pkg._id,
    date: { $gte: monthStart, $lte: monthEnd },
  });

  const bookedMap = new Map(records.map((r) => [toDateKey(r.date), r.bookedSeats]));
  const blackoutSet = new Set((pkg.blackoutDates || []).map(toDateKey));
  const today = normalizeUtcDay(new Date());
  const from = normalizeUtcDay(pkg.availableFrom);
  const to = normalizeUtcDay(pkg.availableTo);

  const days = [];
  for (let day = 1; day <= monthEnd.getUTCDate(); day += 1) {
    const d = new Date(Date.UTC(year, month - 1, day));
    const iso = d.toISOString().slice(0, 10);
    const bookedSeats = bookedMap.get(iso) || 0;
    const seatsLeft = Math.max(0, pkg.capacityPerDate - bookedSeats);

    let reason = null;
    if (pkg.status !== 'published') reason = 'unpublished';
    else if (d < today) reason = 'past';
    else if (d < from || d > to) reason = 'outside_window';
    else if (blackoutSet.has(iso)) reason = 'blackout';
    else if (seatsLeft <= 0) reason = 'sold_out';

    days.push({
      date: iso,
      capacityPerDate: pkg.capacityPerDate,
      bookedSeats,
      seatsLeft,
      isAvailable: reason === null,
      reason,
    });
  }

  return { month: `${year}-${String(month).padStart(2, '0')}`, capacityPerDate: pkg.capacityPerDate, days };
};

const reserveSeatsAtomic = async (packageId, rawStartDate, count, capacityPerDate) => {
  const date = normalizeUtcDay(rawStartDate);
  const maxExisting = capacityPerDate - count;
  if (maxExisting < 0) throw new ApiError(409, 'Requested seats exceed package capacity');

  try {
    return await Availability.findOneAndUpdate(
      { packageId, date, $or: [{ bookedSeats: { $lte: maxExisting } }, { bookedSeats: { $exists: false } }] },
      { $inc: { bookedSeats: count }, $setOnInsert: { packageId, date } },
      { upsert: true, new: true }
    );
  } catch (err) {
    if (err.code === 11000) throw new ApiError(409, 'Not enough seats left for the selected date');
    throw err;
  }
};

const releaseSeats = async (packageId, rawStartDate, count) => {
  const date = normalizeUtcDay(rawStartDate);
  const updated = await Availability.findOneAndUpdate(
    { packageId, date, bookedSeats: { $gte: count } },
    { $inc: { bookedSeats: -count } },
    { new: true }
  );
  if (!updated) await Availability.findOneAndUpdate({ packageId, date }, { $set: { bookedSeats: 0 } });
};

const ALLOWED_TRANSITIONS = {
  Pending: ['Confirmed', 'Rejected', 'Cancelled'],
  Confirmed: ['Cancelled', 'Completed'],
  Completed: [],
  Cancelled: [],
  Rejected: [],
};

const generateBookingRef = async () => {
  const d = new Date();
  const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  for (let i = 0; i < 6; i += 1) {
    const ref = `WBK-${ymd}-${crypto.randomInt(1000, 9999)}`;
    if (!(await Booking.exists({ bookingRef: ref }))) return ref;
  }
  return `WBK-${ymd}-${Date.now().toString().slice(-4)}`;
};

export const calculatePriceBreakdown = (pricePerPerson, travellerCount) => {
  const subtotal = pricePerPerson * travellerCount;
  const taxRate = env.gstRate;
  const taxAmount = Math.round(subtotal * taxRate);
  return { pricePerPerson, subtotal, taxRate, taxAmount, total: subtotal + taxAmount };
};

export const getBookingQuote = async ({ packageId, startDate, travellerCount }) => {
  const pkg = await Package.findById(packageId).populate('destinationId', 'name slug state');
  if (!pkg) throw new ApiError(404, 'Package not found');
  const normalizedStart = validateDateForPackage(pkg, startDate, travellerCount);
  const { seatsLeft } = await getSeatsLeft(pkg, normalizedStart);
  if (seatsLeft < travellerCount) throw new ApiError(409, `Only ${seatsLeft} seat(s) left for this date`);

  return {
    package: {
      _id: pkg._id,
      title: pkg.title,
      type: pkg.type,
      durationDays: pkg.durationDays,
      durationNights: pkg.durationNights,
      destination: pkg.destinationId,
    },
    startDate: normalizedStart,
    endDate: addUtcDays(normalizedStart, Math.max(0, pkg.durationDays - 1)),
    travellerCount,
    seatsLeft,
    price: calculatePriceBreakdown(pkg.pricePerPerson, travellerCount),
  };
};

export const createBooking = async ({ user, body }) => {
  const { packageId, startDate: rawStartDate, travellers, contact, payment, tripId } = body;
  const travellerCount = travellers.length;

  const pkg = await Package.findById(packageId).populate('destinationId', 'name state');
  if (!pkg) throw new ApiError(404, 'Package not found');
  const destinationId = pkg.destinationId?._id || pkg.destinationId;
  const destinationName = pkg.destinationId?.name
    ? `${pkg.destinationId.name}${pkg.destinationId.state ? `, ${pkg.destinationId.state}` : ''}`
    : '';

  const startDate = validateDateForPackage(pkg, rawStartDate, travellerCount);
  const endDate = addUtcDays(startDate, Math.max(0, pkg.durationDays - 1));

  if (await Booking.exists({ userId: user._id, packageId: pkg._id, startDate, status: { $in: ['Pending', 'Confirmed'] } })) {
    throw new ApiError(409, 'You already have an active booking for this package and date');
  }

  let linkedTrip = null;
  if (tripId) {
    linkedTrip = await Trip.findById(tripId);
    if (!linkedTrip) throw new ApiError(404, 'Linked trip not found');
    if (linkedTrip.userId.toString() !== user._id.toString()) throw new ApiError(403, 'You do not own the linked trip');
  }

  const { seatsLeft } = await getSeatsLeft(pkg, startDate);
  if (seatsLeft < travellerCount) throw new ApiError(409, `Only ${seatsLeft} seat(s) left for this date`);

  const price = calculatePriceBreakdown(pkg.pricePerPerson, travellerCount);
  const paymentRecord = processSimulatedPayment({
    method: payment.method,
    amount: price.total,
    upiId: payment.upiId,
    last4: payment.last4,
    bankName: payment.bankName,
  });

  await reserveSeatsAtomic(pkg._id, startDate, travellerCount, pkg.capacityPerDate);

  let booking;
  try {
    booking = await Booking.create({
      bookingRef: await generateBookingRef(),
      userId: user._id,
      packageId: pkg._id,
      providerId: pkg.providerId,
      destinationId,
      tripId: linkedTrip?._id || null,
      startDate,
      endDate,
      travellers: travellers.map((t) => ({ name: t.name.trim(), age: Number(t.age) })),
      travellerCount,
      contact: {
        phone: contact.phone.trim(),
        email: contact.email.trim().toLowerCase(),
        specialRequests: contact.specialRequests?.trim() || '',
      },
      price,
      status: 'Pending',
      payment: paymentRecord,
      statusHistory: [{ status: 'Pending', by: user._id, at: new Date(), note: 'Booking created and payment recorded' }],
    });
  } catch (err) {
    await releaseSeats(pkg._id, startDate, travellerCount);
    throw err;
  }

  if (linkedTrip) {
    linkedTrip.bookingId = booking._id;
    linkedTrip.packageId = pkg._id;
    linkedTrip.status = 'booked';
    await linkedTrip.save();
    await syncPackageItineraryToTrip({ trip: linkedTrip, pkg, userId: user._id, destinationName });
  } else {
    const autoTrip = await Trip.create({
      userId: user._id,
      destinationId,
      packageId: pkg._id,
      title: pkg.title,
      startDate,
      endDate,
      travellers: { adults: travellerCount, children: 0 },
      notes: `Booked ${pkg.type} package (${booking.bookingRef})`,
      status: 'booked',
      bookingId: booking._id,
    });
    booking.tripId = autoTrip._id;
    await booking.save();
    await syncPackageItineraryToTrip({ trip: autoTrip, pkg, userId: user._id, destinationName });
  }

  await createNotification({
    userId: pkg.providerId,
    type: 'booking_created',
    message: `New booking ${booking.bookingRef} received for ${pkg.title}.`,
    link: '/provider/bookings',
    entityId: booking._id,
  });

  return booking;
};

export const transitionBookingStatus = async ({ booking, targetStatus, actor, reason = '' }) => {
  if (!(ALLOWED_TRANSITIONS[booking.status] || []).includes(targetStatus)) {
    throw new ApiError(409, `Invalid booking status transition from ${booking.status} to ${targetStatus}`);
  }

  const today = normalizeUtcDay(new Date());
  const startDay = normalizeUtcDay(booking.startDate);
  const endDay = normalizeUtcDay(booking.endDate);

  if (targetStatus === 'Rejected' && !reason.trim()) {
    throw new ApiError(400, 'Rejection reason is required', [{ field: 'reason', message: 'Rejection reason is required' }]);
  }
  if (targetStatus === 'Cancelled' && startDay < addUtcDays(today, env.cancelWindowDays)) {
    throw new ApiError(409, `Bookings can only be cancelled at least ${env.cancelWindowDays} days before startDate`);
  }
  if (targetStatus === 'Completed' && today <= endDay) {
    throw new ApiError(409, 'Booking can only be marked Completed after endDate');
  }

  if (targetStatus === 'Cancelled' || targetStatus === 'Rejected') {
    await releaseSeats(booking.packageId, booking.startDate, booking.travellerCount);
    booking.payment.status = 'Refunded';
    if (targetStatus === 'Cancelled') booking.cancellationReason = reason.trim();
    else booking.rejectionReason = reason.trim();
  }

  booking.status = targetStatus;
  booking.statusHistory.push({ status: targetStatus, by: actor._id, at: new Date(), note: reason.trim() || `Status updated to ${targetStatus}` });
  await booking.save();

  if (booking.tripId) {
    if (targetStatus === 'Completed') await Trip.findByIdAndUpdate(booking.tripId, { status: 'completed' });
    else if (targetStatus === 'Cancelled' || targetStatus === 'Rejected') {
      await Trip.findByIdAndUpdate(booking.tripId, { status: 'planned', bookingId: null });
    }
  }

  const pkg = await Package.findById(booking.packageId).select('title');
  const title = pkg?.title || 'your package';

  if (targetStatus === 'Cancelled') {
    const isTraveller = actor._id.toString() === booking.userId.toString();
    await createNotification({
      userId: isTraveller ? booking.providerId : booking.userId,
      type: 'booking_cancelled',
      message: `Booking ${booking.bookingRef} for ${title} was cancelled.`,
      link: isTraveller ? '/provider/bookings' : '/traveller/bookings',
      entityId: booking._id,
    });
  } else {
    const map = {
      Confirmed: ['booking_confirmed', `Your booking ${booking.bookingRef} for ${title} is confirmed!`],
      Rejected: ['booking_rejected', `Your booking ${booking.bookingRef} for ${title} was rejected. Refund initiated.`],
      Completed: ['booking_completed', `Your trip ${booking.bookingRef} (${title}) is complete! Share a review.`],
    };
    const msg = map[targetStatus];
    if (msg) await createNotification({ userId: booking.userId, type: msg[0], message: msg[1], link: '/traveller/bookings', entityId: booking._id });
  }

  return booking;
};
