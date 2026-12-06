import mongoose from 'mongoose';
import { CATEGORIES, REGIONS, SEASONS } from '../models/Destination.js';
import { PACKAGE_STATUSES, PACKAGE_TYPES } from '../models/Package.js';
import { ITINERARY_CATEGORIES } from '../models/ItineraryItem.js';
import { BOOKING_STATUSES, PAYMENT_METHODS } from '../models/Booking.js';

const isNonEmpty = (val, min = 1, max = Infinity) =>
  typeof val === 'string' && val.trim().length >= min && val.trim().length <= max;
const isEmail = (val) => typeof val === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
const isPhone = (val) => typeof val === 'string' && /^(\+91[\s-]?)?[6-9]\d{9}$/.test(val.trim());
const isObjId = (val) => mongoose.Types.ObjectId.isValid(val);
const isNum = (val) => typeof val === 'number' && Number.isFinite(val);
const isDate = (val) => Boolean(val && !Number.isNaN(new Date(val).getTime()));
const toUtcDay = (val) => {
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return null;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
};
const isPastDate = (val) => {
  const day = toUtcDay(val);
  if (day === null) return false;
  const todayIso = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  return day < toUtcDay(todayIso);
};

export const validateRegister = (req) => {
  const errors = [];
  const { name, email, password, role, phone, providerProfile } = req.body || {};
  if (!isNonEmpty(name, 2, 60)) errors.push({ field: 'name', message: 'Name must be 2-60 characters' });
  if (!isEmail(email)) errors.push({ field: 'email', message: 'Valid email is required' });
  if (typeof password !== 'string' || password.length < 8) {
    errors.push({ field: 'password', message: 'Password must be at least 8 characters' });
  }
  if (role !== undefined && !['traveller', 'provider', 'admin'].includes(role)) {
    errors.push({ field: 'role', message: 'Role must be traveller or provider' });
  }
  if (phone && !isPhone(phone)) {
    errors.push({ field: 'phone', message: 'Valid 10-digit Indian mobile number required' });
  }
  if (role === 'provider' && !isNonEmpty(providerProfile?.businessName, 2, 100)) {
    errors.push({ field: 'providerProfile.businessName', message: 'Business name is required (2-100 chars)' });
  }
  return errors;
};

export const validateLogin = (req) => {
  const errors = [];
  const { email, password } = req.body || {};
  if (!isEmail(email)) errors.push({ field: 'email', message: 'Valid email is required' });
  if (!isNonEmpty(password, 1)) errors.push({ field: 'password', message: 'Password is required' });
  return errors;
};

export const validateChangePassword = (req) => {
  const errors = [];
  const { currentPassword, newPassword } = req.body || {};
  if (!isNonEmpty(currentPassword, 1)) errors.push({ field: 'currentPassword', message: 'Current password required' });
  if (typeof newPassword !== 'string' || newPassword.length < 8) {
    errors.push({ field: 'newPassword', message: 'New password must be at least 8 characters' });
  }
  return errors;
};

export const validateUpdateProfile = (req) => {
  const errors = [];
  const { name, phone, bio, avatarUrl, preferences, providerProfile } = req.body || {};
  if (name !== undefined && !isNonEmpty(name, 2, 60)) errors.push({ field: 'name', message: 'Name must be 2-60 chars' });
  if (phone !== undefined && phone !== '' && !isPhone(phone)) {
    errors.push({ field: 'phone', message: 'Valid 10-digit Indian mobile number required' });
  }
  if (bio !== undefined && (typeof bio !== 'string' || bio.trim().length > 500)) {
    errors.push({ field: 'bio', message: 'Bio must be at most 500 characters' });
  }
  if (avatarUrl !== undefined && typeof avatarUrl !== 'string') {
    errors.push({ field: 'avatarUrl', message: 'Avatar must be a string' });
  }
  if (preferences !== undefined && (typeof preferences !== 'object' || preferences === null)) {
    errors.push({ field: 'preferences', message: 'Preferences must be an object' });
  }
  if (providerProfile?.businessName !== undefined && !isNonEmpty(providerProfile.businessName, 2, 100)) {
    errors.push({ field: 'providerProfile.businessName', message: 'Business name must be 2-100 chars' });
  }
  return errors;
};

export const validateSavedTraveller = (req) => {
  const errors = [];
  const { name, age } = req.body || {};
  if (!isNonEmpty(name, 2, 60)) errors.push({ field: 'name', message: 'Traveller name must be 2-60 chars' });
  if (!isNum(Number(age)) || Number(age) < 0 || Number(age) > 120) {
    errors.push({ field: 'age', message: 'Age must be between 0 and 120' });
  }
  return errors;
};

export const validateDestinationPayload = (req) => {
  const errors = [];
  const b = req.body || {};
  const create = req.method === 'POST';
  if ((create || b.name !== undefined) && !isNonEmpty(b.name, 2, 100)) errors.push({ field: 'name', message: 'Name 2-100 chars' });
  if ((create || b.state !== undefined) && !isNonEmpty(b.state, 2, 80)) errors.push({ field: 'state', message: 'State required' });
  if ((create || b.region !== undefined) && !REGIONS.includes(b.region)) errors.push({ field: 'region', message: 'Invalid region' });
  if (b.categories && (!Array.isArray(b.categories) || b.categories.some((c) => !CATEGORIES.includes(c)))) {
    errors.push({ field: 'categories', message: 'Invalid category' });
  }
  if (b.bestSeason && (!Array.isArray(b.bestSeason) || b.bestSeason.some((s) => !SEASONS.includes(s)))) {
    errors.push({ field: 'bestSeason', message: 'Invalid season' });
  }
  if (b.avgBudgetPerDay !== undefined && (!isNum(Number(b.avgBudgetPerDay)) || Number(b.avgBudgetPerDay) < 0)) {
    errors.push({ field: 'avgBudgetPerDay', message: 'Budget must be >= 0' });
  }
  return errors;
};

export const validateSavedDestinationParam = (req) =>
  isObjId(req.params?.destinationId) ? [] : [{ field: 'destinationId', message: 'Valid destinationId required' }];

export const validatePackagePayload = (req) => {
  const errors = [];
  const b = req.body || {};
  const create = req.method === 'POST';
  if ((create || b.destinationId !== undefined) && !isObjId(b.destinationId)) {
    errors.push({ field: 'destinationId', message: 'Valid destinationId required' });
  }
  if ((create || b.type !== undefined) && !PACKAGE_TYPES.includes(b.type)) {
    errors.push({ field: 'type', message: 'Invalid package type' });
  }
  if ((create || b.title !== undefined) && !isNonEmpty(b.title, 3, 140)) {
    errors.push({ field: 'title', message: 'Title must be 3-140 chars' });
  }
  if ((create || b.location !== undefined) && !isNonEmpty(b.location, 2, 160)) {
    errors.push({ field: 'location', message: 'Location is required (2-160 chars)' });
  }
  if (b.type === 'activity') {
    if ((create || b.activityTiming !== undefined) && !isNonEmpty(b.activityTiming, 2, 120)) {
      errors.push({ field: 'activityTiming', message: 'Activity timing is required' });
    }
    if ((create || b.description !== undefined) && !isNonEmpty(b.description, 10, 2000)) {
      errors.push({ field: 'description', message: 'Activity details must be at least 10 characters' });
    }
  }
  if (b.type === 'hotel') {
    if (
      (create || b.services !== undefined) &&
      (!Array.isArray(b.services) || b.services.filter((s) => isNonEmpty(s, 1, 80)).length === 0)
    ) {
      errors.push({ field: 'services', message: 'At least one hotel service is required' });
    }
  }
  if (b.type === 'tour') {
    if ((create || b.travelTime !== undefined) && !isNonEmpty(b.travelTime, 2, 140)) {
      errors.push({ field: 'travelTime', message: 'Travel time to reach the place is required' });
    }
  }
  if (Array.isArray(b.itineraryOutline)) {
    b.itineraryOutline.forEach((step, idx) => {
      if (!isNum(Number(step?.day)) || Number(step.day) < 1) {
        errors.push({ field: `itineraryOutline[${idx}].day`, message: 'Day must be >= 1' });
      }
      if (!isNonEmpty(step?.title, 2, 120)) {
        errors.push({ field: `itineraryOutline[${idx}].title`, message: 'Day title must be 2-120 chars' });
      }
    });
  }
  if ((create || b.durationDays !== undefined) && (!isNum(Number(b.durationDays)) || Number(b.durationDays) < 1)) {
    errors.push({ field: 'durationDays', message: 'durationDays must be >= 1' });
  }
  if ((create || b.pricePerPerson !== undefined) && (!isNum(Number(b.pricePerPerson)) || Number(b.pricePerPerson) < 1)) {
    errors.push({ field: 'pricePerPerson', message: 'pricePerPerson must be >= 1' });
  }
  if ((create || b.capacityPerDate !== undefined) && (!isNum(Number(b.capacityPerDate)) || Number(b.capacityPerDate) < 1)) {
    errors.push({ field: 'capacityPerDate', message: 'capacityPerDate must be >= 1' });
  }
  if ((create || b.availableFrom !== undefined) && !isDate(b.availableFrom)) {
    errors.push({ field: 'availableFrom', message: 'Valid availableFrom required' });
  } else if (b.availableFrom && isDate(b.availableFrom) && isPastDate(b.availableFrom)) {
    errors.push({ field: 'availableFrom', message: 'availableFrom cannot be in the past' });
  }
  if ((create || b.availableTo !== undefined) && !isDate(b.availableTo)) {
    errors.push({ field: 'availableTo', message: 'Valid availableTo required' });
  } else if (b.availableTo && isDate(b.availableTo) && isPastDate(b.availableTo)) {
    errors.push({ field: 'availableTo', message: 'availableTo cannot be in the past' });
  }
  if (b.availableFrom && b.availableTo && isDate(b.availableFrom) && isDate(b.availableTo) && new Date(b.availableTo) < new Date(b.availableFrom)) {
    errors.push({ field: 'availableTo', message: 'availableTo must not be before availableFrom' });
  }
  if (b.status !== undefined && !PACKAGE_STATUSES.includes(b.status)) {
    errors.push({ field: 'status', message: 'Invalid package status' });
  }
  return errors;
};

export const validatePackageStatus = (req) =>
  PACKAGE_STATUSES.includes(req.body?.status) ? [] : [{ field: 'status', message: 'Invalid package status' }];

export const validateTripPayload = (req) => {
  const errors = [];
  const b = req.body || {};
  const create = req.method === 'POST';
  if ((create || b.destinationId !== undefined) && !isObjId(b.destinationId)) {
    errors.push({ field: 'destinationId', message: 'Valid destinationId required' });
  }
  if ((create || b.title !== undefined) && !isNonEmpty(b.title, 2, 120)) {
    errors.push({ field: 'title', message: 'Title must be 2-120 chars' });
  }
  if ((create || b.startDate !== undefined) && !isDate(b.startDate)) {
    errors.push({ field: 'startDate', message: 'Valid startDate required' });
  } else if (b.startDate && isDate(b.startDate) && isPastDate(b.startDate)) {
    errors.push({ field: 'startDate', message: 'Start date cannot be in the past' });
  }
  if ((create || b.endDate !== undefined) && !isDate(b.endDate)) {
    errors.push({ field: 'endDate', message: 'Valid endDate required' });
  } else if (b.endDate && isDate(b.endDate) && isPastDate(b.endDate)) {
    errors.push({ field: 'endDate', message: 'End date cannot be in the past' });
  }
  if (b.startDate && b.endDate && isDate(b.startDate) && isDate(b.endDate) && new Date(b.endDate) < new Date(b.startDate)) {
    errors.push({ field: 'endDate', message: 'endDate must not be before startDate' });
  }
  if (b.travellers && (!isNum(Number(b.travellers.adults)) || Number(b.travellers.adults) < 1)) {
    errors.push({ field: 'travellers.adults', message: 'At least 1 adult required' });
  }
  return errors;
};

export const validateItineraryPayload = (req) => {
  const errors = [];
  const b = req.body || {};
  const create = req.method === 'POST';
  if ((create || b.dayNumber !== undefined) && (!isNum(Number(b.dayNumber)) || Number(b.dayNumber) < 1)) {
    errors.push({ field: 'dayNumber', message: 'dayNumber must be >= 1' });
  }
  if ((create || b.title !== undefined) && !isNonEmpty(b.title, 2, 120)) {
    errors.push({ field: 'title', message: 'Activity title must be 2-120 chars' });
  }
  if (b.time && !/^([01]\d|2[0-3]):([0-5]\d)$/.test(b.time)) {
    errors.push({ field: 'time', message: 'time must be HH:mm' });
  }
  if (b.category !== undefined && !ITINERARY_CATEGORIES.includes(b.category)) {
    errors.push({ field: 'category', message: 'Invalid category' });
  }
  return errors;
};

export const validateQuotePayload = (req) => {
  const errors = [];
  const { packageId, startDate, travellerCount } = req.body || {};
  if (!isObjId(packageId)) errors.push({ field: 'packageId', message: 'Valid packageId required' });
  if (!isDate(startDate)) errors.push({ field: 'startDate', message: 'Valid startDate required' });
  else if (isPastDate(startDate)) errors.push({ field: 'startDate', message: 'Cannot quote a date in the past' });
  if (!isNum(Number(travellerCount)) || Number(travellerCount) < 1) {
    errors.push({ field: 'travellerCount', message: 'travellerCount must be >= 1' });
  }
  return errors;
};

export const validateCreateBookingPayload = (req) => {
  const errors = [];
  const { packageId, startDate, travellers, contact, payment, tripId } = req.body || {};
  if (!isObjId(packageId)) errors.push({ field: 'packageId', message: 'Valid packageId required' });
  if (!isDate(startDate)) errors.push({ field: 'startDate', message: 'Valid startDate required' });
  else if (isPastDate(startDate)) errors.push({ field: 'startDate', message: 'Cannot book a date in the past' });
  if (!Array.isArray(travellers) || travellers.length < 1) {
    errors.push({ field: 'travellers', message: 'At least 1 traveller required' });
  } else {
    travellers.forEach((t, i) => {
      if (!isNonEmpty(t?.name, 2, 60)) errors.push({ field: `travellers[${i}].name`, message: 'Name 2-60 chars' });
      if (!isNum(Number(t?.age)) || Number(t.age) < 0 || Number(t.age) > 120) {
        errors.push({ field: `travellers[${i}].age`, message: 'Age 0-120' });
      }
    });
  }
  if (!contact || !isPhone(contact.phone) || !isEmail(contact.email)) {
    errors.push({ field: 'contact', message: 'Valid phone and email required' });
  }
  if (!payment || !PAYMENT_METHODS.includes(payment.method)) {
    errors.push({ field: 'payment.method', message: 'Invalid payment method' });
  } else if (payment.method === 'upi') {
    if (
      typeof payment.upiId !== 'string' ||
      !/^[\w.-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(payment.upiId.trim())
    ) {
      errors.push({ field: 'payment.upiId', message: 'Valid UPI ID is required (e.g. name@upi)' });
    }
  } else if (payment.method === 'card') {
    if (typeof payment.last4 !== 'string' || !/^\d{4}$/.test(payment.last4.trim())) {
      errors.push({ field: 'payment.last4', message: 'Valid card last 4 digits required' });
    }
  } else if (payment.method === 'netbanking') {
    if (!isNonEmpty(payment.bankName, 2, 80)) {
      errors.push({ field: 'payment.bankName', message: 'Please select a bank for netbanking' });
    }
  }
  if (tripId && !isObjId(tripId)) errors.push({ field: 'tripId', message: 'Invalid tripId' });
  return errors;
};

export const validateRejectBookingPayload = (req) =>
  isNonEmpty(req.body?.reason, 3, 500) ? [] : [{ field: 'reason', message: 'Rejection reason (3-500 chars) required' }];

export const validateCreateReview = (req) => {
  const errors = [];
  const { bookingId, rating, comment } = req.body || {};
  if (!isObjId(bookingId)) errors.push({ field: 'bookingId', message: 'Valid bookingId required' });
  if (!isNum(Number(rating)) || Number(rating) < 1 || Number(rating) > 5) {
    errors.push({ field: 'rating', message: 'Rating must be 1-5' });
  }
  if (comment && String(comment).length > 1000) errors.push({ field: 'comment', message: 'Comment max 1000 chars' });
  return errors;
};

export const validateUpdateReview = (req) => {
  const errors = [];
  const { rating, comment } = req.body || {};
  if (rating !== undefined && (!isNum(Number(rating)) || Number(rating) < 1 || Number(rating) > 5)) {
    errors.push({ field: 'rating', message: 'Rating must be 1-5' });
  }
  if (comment !== undefined && String(comment).length > 1000) {
    errors.push({ field: 'comment', message: 'Comment max 1000 chars' });
  }
  return errors;
};

export const validateUserStatusUpdate = (req) =>
  typeof req.body?.isActive === 'boolean' ? [] : [{ field: 'isActive', message: 'isActive must be boolean' }];

export const validateProviderVerification = (req) =>
  ['approved', 'rejected', 'pending'].includes(req.body?.verificationStatus)
    ? []
    : [{ field: 'verificationStatus', message: 'Invalid verificationStatus' }];

export const validateAdminBookingStatus = (req) => {
  const errors = [];
  const { status, reason } = req.body || {};
  if (!BOOKING_STATUSES.includes(status)) errors.push({ field: 'status', message: 'Invalid booking status' });
  if (status === 'Rejected' && !isNonEmpty(reason, 3, 500)) {
    errors.push({ field: 'reason', message: 'Reason required when rejecting' });
  }
  return errors;
};

export const validateReviewHide = (req) =>
  typeof req.body?.isHidden === 'boolean' ? [] : [{ field: 'isHidden', message: 'isHidden must be boolean' }];
