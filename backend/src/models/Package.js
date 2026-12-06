import mongoose from 'mongoose';

const { Schema } = mongoose;

export const PACKAGE_TYPES = ['tour', 'hotel', 'activity'];
export const PACKAGE_STATUSES = ['draft', 'published', 'unpublished'];

const packageSchema = new Schema(
  {
    providerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    destinationId: { type: Schema.Types.ObjectId, ref: 'Destination', required: true },
    type: { type: String, required: true, enum: PACKAGE_TYPES },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    location: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    activityTiming: { type: String, trim: true, default: '' },
    services: [{ type: String, trim: true }],
    checkInOut: { type: String, trim: true, default: '' },
    travelTime: { type: String, trim: true, default: '' },
    durationDays: { type: Number, required: true, min: 1 },
    durationNights: { type: Number, default: 0, min: 0 },
    pricePerPerson: { type: Number, required: true, min: 1 },
    capacityPerDate: { type: Number, required: true, min: 1 },
    availableFrom: { type: Date, required: true },
    availableTo: {
      type: Date,
      required: true,
      validate: {
        validator: function (val) {
          return !this.availableFrom || val >= this.availableFrom;
        },
        message: 'availableTo must not be before availableFrom',
      },
    },
    blackoutDates: [{ type: Date }],
    inclusions: [{ type: String, trim: true }],
    exclusions: [{ type: String, trim: true }],
    itineraryOutline: [
      {
        day: { type: Number, required: true, min: 1 },
        title: { type: String, required: true, trim: true },
        description: { type: String, trim: true, default: '' },
      },
    ],
    images: [{ type: String, trim: true }],
    difficulty: { type: String, trim: true, default: '' },
    avgRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: PACKAGE_STATUSES, default: 'draft' },
  },
  { timestamps: true }
);

packageSchema.index({ destinationId: 1, providerId: 1, status: 1 });
packageSchema.index({ title: 'text', description: 'text' });

const Package = mongoose.model('Package', packageSchema);
export default Package;
