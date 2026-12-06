import mongoose from 'mongoose';

const { Schema } = mongoose;

const savedTravellerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    age: { type: Number, required: true, min: 0, max: 120 },
    relation: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name must be at most 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    role: {
      type: String,
      enum: ['traveller', 'provider', 'admin'],
      default: 'traveller',
    },
    phone: {
      type: String,
      trim: true,
      validate: {
        validator: (val) => !val || /^(\+91[\s-]?)?[6-9]\d{9}$/.test(val),
        message: 'Please provide a valid Indian mobile number',
      },
    },
    avatarUrl: { type: String, trim: true, default: '' },
    bio: { type: String, trim: true, maxlength: 500, default: '' },
    isActive: { type: Boolean, default: true },
    providerProfile: {
      businessName: { type: String, trim: true, default: '' },
      description: { type: String, trim: true, default: '' },
      website: { type: String, trim: true, default: '' },
      verificationStatus: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending',
      },
    },
    preferences: {
      interests: [{ type: String, trim: true }],
      budgetRange: { type: String, trim: true, default: '' },
      preferredSeason: { type: String, trim: true, default: '' },
    },
    savedTravellers: [savedTravellerSchema],
  },
  { timestamps: true }
);

const User = mongoose.model('User', userSchema);
export default User;
