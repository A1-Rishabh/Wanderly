import mongoose from 'mongoose';

const { Schema } = mongoose;

const availabilitySchema = new Schema(
  {
    packageId: { type: Schema.Types.ObjectId, ref: 'Package', required: true },
    date: { type: Date, required: true },
    bookedSeats: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

availabilitySchema.index({ packageId: 1, date: 1 }, { unique: true });

const Availability = mongoose.model('Availability', availabilitySchema);
export default Availability;
