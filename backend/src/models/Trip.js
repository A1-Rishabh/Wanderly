import mongoose from 'mongoose';

const { Schema } = mongoose;

const tripSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    destinationId: { type: Schema.Types.ObjectId, ref: 'Destination', required: true },
    packageId: { type: Schema.Types.ObjectId, ref: 'Package', default: null },
    title: { type: String, required: true, trim: true },
    startDate: { type: Date, required: true },
    endDate: {
      type: Date,
      required: true,
      validate: {
        validator: function (val) {
          return !this.startDate || val >= this.startDate;
        },
        message: 'endDate must not be before startDate',
      },
    },
    travellers: {
      adults: { type: Number, required: true, min: 1, default: 1 },
      children: { type: Number, default: 0, min: 0 },
    },
    notes: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['draft', 'planned', 'booked', 'completed'],
      default: 'draft',
    },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', default: null },
  },
  { timestamps: true }
);

const Trip = mongoose.model('Trip', tripSchema);
export default Trip;
