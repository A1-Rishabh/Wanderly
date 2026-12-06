import mongoose from 'mongoose';

const { Schema } = mongoose;

export const REGIONS = ['North', 'South', 'East', 'West', 'Central', 'North-East', 'Islands'];
export const CATEGORIES = [
  'Heritage',
  'Beach',
  'Hill Station',
  'Spiritual',
  'Wildlife',
  'Adventure',
  'City',
  'Nature',
];
export const SEASONS = ['Winter', 'Summer', 'Monsoon', 'Autumn', 'Spring'];

const destinationSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    state: { type: String, required: true, trim: true },
    region: { type: String, required: true, enum: REGIONS },
    shortDescription: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    coverImage: { type: String, trim: true, default: '' },
    images: [
      {
        url: { type: String, required: true, trim: true },
        caption: { type: String, trim: true, default: '' },
      },
    ],
    categories: [{ type: String, enum: CATEGORIES }],
    bestSeason: [{ type: String, enum: SEASONS }],
    bestTimeToVisit: { type: String, trim: true, default: '' },
    avgBudgetPerDay: { type: Number, min: 0, default: 0 },
    highlights: [{ type: String, trim: true }],
    coordinates: {
      lat: { type: Number },
      lng: { type: Number },
    },
    avgRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    isFeatured: { type: Boolean, default: false },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: true }
);

destinationSchema.index({ name: 'text', state: 'text', description: 'text' });
destinationSchema.index({ categories: 1, state: 1 });

const Destination = mongoose.model('Destination', destinationSchema);
export default Destination;
