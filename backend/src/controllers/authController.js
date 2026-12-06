import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { Notification, User } from '../models/index.js';
import ApiError, {
  assertValidId,
  asyncHandler,
  buildPageMeta,
  getPagination,
  sendSuccess,
} from '../utils/helpers.js';

const signToken = (user) => {
  if (!env.jwtSecret) throw new ApiError(500, 'JWT_SECRET is not configured');
  return jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
};

const sanitizeUser = (userDoc) => {
  const obj = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  delete obj.passwordHash;
  return obj;
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'traveller', phone, providerProfile } = req.body;
  if (role === 'admin') throw new ApiError(403, 'Admin accounts cannot be created via public registration');

  const normalizedEmail = email.trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) {
    throw new ApiError(409, 'Email is already registered', [{ field: 'email', message: 'Email is already registered' }]);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const userData = { name: name.trim(), email: normalizedEmail, passwordHash, role, phone: phone?.trim() || undefined };

  if (role === 'provider') {
    userData.providerProfile = {
      businessName: providerProfile?.businessName?.trim() || '',
      description: providerProfile?.description?.trim() || '',
      website: providerProfile?.website?.trim() || '',
      verificationStatus: 'pending',
    };
  }

  const user = await User.create(userData);
  sendSuccess(res, 201, 'Registration successful', { token: signToken(user), user: sanitizeUser(user) });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (!user.isActive) throw new ApiError(403, 'Account is deactivated. Contact support.');

  sendSuccess(res, 200, 'Login successful', { token: signToken(user), user: sanitizeUser(user) });
});

export const logout = asyncHandler(async (_req, res) => {
  sendSuccess(res, 200, 'Logged out successfully', null);
});

export const getMe = asyncHandler(async (req, res) => {
  sendSuccess(res, 200, 'Current user fetched', { user: sanitizeUser(req.user) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) throw new ApiError(404, 'User not found');
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new ApiError(400, 'Current password is incorrect', [{ field: 'currentPassword', message: 'Incorrect password' }]);
  }
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();
  sendSuccess(res, 200, 'Password updated successfully', null);
});

export const getProfile = asyncHandler(async (req, res) => {
  sendSuccess(res, 200, 'Profile fetched', { user: req.user });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, avatarUrl, bio, preferences, providerProfile } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, 'User not found');

  if (name !== undefined) user.name = name.trim();
  if (phone !== undefined) user.phone = phone.trim() || undefined;
  if (avatarUrl !== undefined) user.avatarUrl = avatarUrl.trim();
  if (bio !== undefined) user.bio = bio.trim();

  if (preferences !== undefined) {
    user.preferences = {
      interests: Array.isArray(preferences.interests)
        ? preferences.interests.map((i) => String(i).trim()).filter(Boolean)
        : user.preferences?.interests || [],
      budgetRange: preferences.budgetRange !== undefined ? String(preferences.budgetRange).trim() : user.preferences?.budgetRange || '',
      preferredSeason: preferences.preferredSeason !== undefined ? String(preferences.preferredSeason).trim() : user.preferences?.preferredSeason || '',
    };
  }

  if (providerProfile !== undefined && user.role === 'provider') {
    user.providerProfile = {
      businessName: providerProfile.businessName !== undefined ? providerProfile.businessName.trim() : user.providerProfile?.businessName || '',
      description: providerProfile.description !== undefined ? providerProfile.description.trim() : user.providerProfile?.description || '',
      website: providerProfile.website !== undefined ? providerProfile.website.trim() : user.providerProfile?.website || '',
      verificationStatus: user.providerProfile?.verificationStatus || 'pending',
    };
  }

  await user.save();
  sendSuccess(res, 200, 'Profile updated successfully', { user });
});

export const listSavedTravellers = asyncHandler(async (req, res) => {
  sendSuccess(res, 200, 'Saved travellers fetched', { travellers: req.user.savedTravellers || [] });
});

export const addSavedTraveller = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.savedTravellers.push({ name: req.body.name.trim(), age: Number(req.body.age), relation: req.body.relation?.trim() || '' });
  await user.save();
  sendSuccess(res, 201, 'Saved traveller added', {
    traveller: user.savedTravellers[user.savedTravellers.length - 1],
    travellers: user.savedTravellers,
  });
});

export const updateSavedTraveller = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const entry = user.savedTravellers.id(req.params.id);
  if (!entry) throw new ApiError(404, 'Saved traveller not found');
  entry.name = req.body.name.trim();
  entry.age = Number(req.body.age);
  if (req.body.relation !== undefined) entry.relation = req.body.relation.trim();
  await user.save();
  sendSuccess(res, 200, 'Saved traveller updated', { traveller: entry, travellers: user.savedTravellers });
});

export const deleteSavedTraveller = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const entry = user.savedTravellers.id(req.params.id);
  if (!entry) throw new ApiError(404, 'Saved traveller not found');
  entry.deleteOne();
  await user.save();
  sendSuccess(res, 200, 'Saved traveller removed', { travellers: user.savedTravellers });
});

export const listNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20);
  const filter = { userId: req.user._id };
  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ userId: req.user._id, readAt: null }),
  ]);
  sendSuccess(res, 200, 'Notifications fetched', { notifications }, buildPageMeta(page, limit, total, { unreadCount }));
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'notification id');
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: { readAt: new Date() } },
    { new: true }
  );
  if (!notification) throw new ApiError(404, 'Notification not found');
  sendSuccess(res, 200, 'Notification marked as read', { notification });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ userId: req.user._id, readAt: null }, { $set: { readAt: new Date() } });
  sendSuccess(res, 200, 'All notifications marked as read', null);
});
