import mongoose from 'mongoose';

const { Schema } = mongoose;

export const ITINERARY_CATEGORIES = [
  'sightseeing',
  'food',
  'stay',
  'transport',
  'activity',
  'other',
];

const itineraryItemSchema = new Schema(
  {
    tripId: { type: Schema.Types.ObjectId, ref: 'Trip', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    dayNumber: { type: Number, required: true, min: 1 },
    order: { type: Number, required: true, min: 0, default: 1 },
    title: { type: String, required: true, trim: true },
    location: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
    time: {
      type: String,
      trim: true,
      validate: {
        validator: (val) => !val || /^([01]\d|2[0-3]):([0-5]\d)$/.test(val),
        message: 'time must be in HH:mm format',
      },
    },
    category: { type: String, enum: ITINERARY_CATEGORIES, default: 'other' },
    estimatedCost: { type: Number, min: 0 },
  },
  { timestamps: true }
);

itineraryItemSchema.index({ tripId: 1, dayNumber: 1, order: 1 });

const ItineraryItem = mongoose.model('ItineraryItem', itineraryItemSchema);
export default ItineraryItem;
