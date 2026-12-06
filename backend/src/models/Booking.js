import mongoose from 'mongoose';

const { Schema } = mongoose;

export const BOOKING_STATUSES = ['Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected'];
export const PAYMENT_METHODS = ['upi', 'card', 'netbanking'];
export const PAYMENT_STATUSES = ['Paid', 'Refunded', 'Failed'];

const bookingSchema = new Schema(
  {
    bookingRef: { type: String, required: true, unique: true, trim: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    packageId: { type: Schema.Types.ObjectId, ref: 'Package', required: true },
    providerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    destinationId: { type: Schema.Types.ObjectId, ref: 'Destination', required: true },
    tripId: { type: Schema.Types.ObjectId, ref: 'Trip', default: null },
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
    travellers: [
      {
        name: { type: String, required: true, trim: true },
        age: { type: Number, required: true, min: 0, max: 120 },
      },
    ],
    travellerCount: { type: Number, required: true, min: 1 },
    contact: {
      phone: { type: String, required: true, trim: true },
      email: { type: String, required: true, lowercase: true, trim: true },
      specialRequests: { type: String, trim: true, default: '' },
    },
    price: {
      pricePerPerson: { type: Number, required: true, min: 1 },
      subtotal: { type: Number, required: true, min: 1 },
      taxRate: { type: Number, required: true, min: 0 },
      taxAmount: { type: Number, required: true, min: 0 },
      total: { type: Number, required: true, min: 1 },
    },
    status: { type: String, enum: BOOKING_STATUSES, default: 'Pending' },
    payment: {
      method: { type: String, enum: PAYMENT_METHODS, required: true },
      status: { type: String, enum: PAYMENT_STATUSES, required: true },
      transactionId: { type: String, required: true, trim: true },
      paidAt: { type: Date },
      amount: { type: Number, required: true, min: 0 },
      detail: { type: String, trim: true, default: '' },
      isTest: { type: Boolean, default: true },
    },
    statusHistory: [
      {
        status: { type: String, enum: BOOKING_STATUSES, required: true },
        by: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        at: { type: Date, default: Date.now },
        note: { type: String, trim: true, default: '' },
      },
    ],
    cancellationReason: { type: String, trim: true, default: '' },
    rejectionReason: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

bookingSchema.index({ userId: 1, createdAt: -1 });
bookingSchema.index({ providerId: 1, status: 1 });
bookingSchema.index({ packageId: 1, startDate: 1 });

const Booking = mongoose.model('Booking', bookingSchema);
export default Booking;
