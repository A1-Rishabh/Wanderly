import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { User } from '../models/index.js';
import ApiError, { asyncHandler } from '../utils/helpers.js';

export const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required');
  }

  const token = authHeader.slice(7).trim();
  if (!token) throw new ApiError(401, 'Authentication required');
  if (!env.jwtSecret) throw new ApiError(500, 'JWT_SECRET is not configured');

  const decoded = jwt.verify(token, env.jwtSecret);
  const user = await User.findById(decoded.id);
  if (!user) throw new ApiError(401, 'User no longer exists');
  if (!user.isActive) throw new ApiError(403, 'Account is deactivated. Contact support.');

  req.user = user;
  next();
});

export const optionalProtect = async (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ') || !env.jwtSecret) return next();
    const token = authHeader.slice(7).trim();
    if (!token) return next();

    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.id);
    if (user && user.isActive) req.user = user;
  } catch {
    // Public route: ignore invalid optional tokens
  }
  return next();
};

export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) return next(new ApiError(401, 'Authentication required'));
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action'));
  }
  return next();
};

export const validate = (validatorFn) => (req, _res, next) => {
  const errors = validatorFn(req);
  if (Array.isArray(errors) && errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', errors));
  }
  return next();
};

export const isOwnerOrAdmin = (doc, user, ownerField = 'userId') => {
  if (!doc || !user) return false;
  if (user.role === 'admin') return true;
  const ownerId = doc[ownerField]?._id || doc[ownerField];
  return Boolean(ownerId && ownerId.toString() === user._id.toString());
};
