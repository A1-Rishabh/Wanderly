import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import env from '../config/env.js';
import {
  User,
  Destination,
  Package,
  Availability,
  Trip,
  ItineraryItem,
  Booking,
  Review,
  SavedDestination,
  Notification,
} from '../models/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const readJson = async (filename) => {
  const filePath = path.join(__dirname, 'data', filename);
  const raw = await fs.readFile(filePath, 'utf-8');
  return JSON.parse(raw);
};

const normalizeUtcDay = (dateInput) => {
  const d = new Date(dateInput);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

const addDays = (date, days) => {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
};

const recalculateRatings = async () => {
  const packageStats = await Review.aggregate([
    { $match: { isHidden: false } },
    {
      $group: {
        _id: '$packageId',
        avgRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 },
      },
    },
  ]);

  for (const stat of packageStats) {
    await Package.findByIdAndUpdate(stat._id, {
      avgRating: Number(stat.avgRating.toFixed(1)),
      reviewCount: stat.reviewCount,
    });
  }

  const destinationStats = await Review.aggregate([
    { $match: { isHidden: false } },
    {
      $group: {
        _id: '$destinationId',
        avgRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 },
      },
    },
  ]);

  for (const stat of destinationStats) {
    await Destination.findByIdAndUpdate(stat._id, {
      avgRating: Number(stat.avgRating.toFixed(1)),
      reviewCount: stat.reviewCount,
    });
  }
};

const seedDatabase = async () => {
  try {
    await connectDB();

    console.log('Clearing existing collections...');
    await Promise.all([
      Notification.deleteMany({}),
      SavedDestination.deleteMany({}),
      Review.deleteMany({}),
      Booking.deleteMany({}),
      ItineraryItem.deleteMany({}),
      Trip.deleteMany({}),
      Availability.deleteMany({}),
      Package.deleteMany({}),
      Destination.deleteMany({}),
      User.deleteMany({}),
    ]);

    const [usersData, destinationsData, packagesData, bookingsData] = await Promise.all([
      readJson('users.json'),
      readJson('destinations.json'),
      readJson('packages.json'),
      readJson('bookings.json'),
    ]);

    const passwordHash = await bcrypt.hash('Demo@1234', 10);
    const createdUsers = await User.insertMany(
      usersData.map((user) => ({
        ...user,
        passwordHash,
      }))
    );
    const userByEmail = new Map(createdUsers.map((u) => [u.email, u]));

    const createdDestinations = await Destination.insertMany(destinationsData);
    const destinationBySlug = new Map(createdDestinations.map((d) => [d.slug, d]));

    const packageDocs = packagesData.map((pkg) => {
      const provider = userByEmail.get(pkg.providerEmail);
      const destination = destinationBySlug.get(pkg.destinationSlug);
      if (!provider || !destination) {
        throw new Error(`Invalid seed package reference: ${pkg.slug}`);
      }
      const { providerEmail, destinationSlug, ...rest } = pkg;
      return {
        ...rest,
        providerId: provider._id,
        destinationId: destination._id,
        availableFrom: normalizeUtcDay(rest.availableFrom),
        availableTo: normalizeUtcDay(rest.availableTo),
        blackoutDates: (rest.blackoutDates || []).map(normalizeUtcDay),
      };
    });

    const createdPackages = await Package.insertMany(packageDocs);
    const packageBySlug = new Map(createdPackages.map((p) => [p.slug, p]));

    const availabilityMap = new Map();
    const reviewDocs = [];
    const notificationDocs = [];
    const createdBookings = [];

    for (const item of bookingsData) {
      const user = userByEmail.get(item.userEmail);
      const pkg = packageBySlug.get(item.packageSlug);
      if (!user || !pkg) {
        throw new Error(`Invalid seed booking reference: ${item.bookingRef}`);
      }

      const startDate = normalizeUtcDay(item.startDate);
      const endDate = addDays(startDate, Math.max(0, pkg.durationDays - 1));
      const travellerCount = item.travellers.length;
      const subtotal = pkg.pricePerPerson * travellerCount;
      const taxRate = env.gstRate;
      const taxAmount = Math.round(subtotal * taxRate);
      const total = subtotal + taxAmount;

      const statusHistory = [
        {
          status: 'Pending',
          by: user._id,
          at: addDays(startDate, -14),
          note: 'Booking created via Wanderly checkout',
        },
      ];

      if (item.status !== 'Pending') {
        statusHistory.push({
          status: item.status,
          by: item.status === 'Cancelled' ? user._id : pkg.providerId,
          at: addDays(startDate, -10),
          note: item.rejectionReason || item.cancellationReason || `Booking ${item.status.toLowerCase()}`,
        });
      }

      const booking = await Booking.create({
        bookingRef: item.bookingRef,
        userId: user._id,
        packageId: pkg._id,
        providerId: pkg.providerId,
        destinationId: pkg.destinationId,
        startDate,
        endDate,
        travellers: item.travellers,
        travellerCount,
        contact: item.contact,
        price: {
          pricePerPerson: pkg.pricePerPerson,
          subtotal,
          taxRate,
          taxAmount,
          total,
        },
        status: item.status,
        payment: {
          method: item.paymentMethod,
          status: item.paymentStatus,
          transactionId: item.transactionId,
          paidAt: addDays(startDate, -14),
          amount: total,
          isTest: true,
        },
        statusHistory,
        cancellationReason: item.cancellationReason || '',
        rejectionReason: item.rejectionReason || '',
      });

      createdBookings.push(booking);

      if (item.status === 'Pending' || item.status === 'Confirmed') {
        const key = `${pkg._id.toString()}_${startDate.toISOString()}`;
        availabilityMap.set(key, {
          packageId: pkg._id,
          date: startDate,
          bookedSeats: (availabilityMap.get(key)?.bookedSeats || 0) + travellerCount,
        });
      }

      if (item.review && item.status === 'Completed') {
        reviewDocs.push({
          userId: user._id,
          packageId: pkg._id,
          destinationId: pkg.destinationId,
          bookingId: booking._id,
          rating: item.review.rating,
          title: item.review.title,
          comment: item.review.comment,
          isHidden: false,
        });
      }

      if (item.status === 'Confirmed') {
        notificationDocs.push({
          userId: user._id,
          type: 'booking_confirmed',
          message: `Your booking ${booking.bookingRef} for ${pkg.title} has been confirmed.`,
          link: '/traveller/bookings',
          entityId: booking._id,
        });
      } else if (item.status === 'Pending') {
        notificationDocs.push({
          userId: pkg.providerId,
          type: 'booking_created',
          message: `New booking request ${booking.bookingRef} received for ${pkg.title}.`,
          link: '/provider/bookings',
          entityId: booking._id,
        });
      }
    }

    if (availabilityMap.size > 0) {
      await Availability.insertMany(Array.from(availabilityMap.values()));
    }
    if (reviewDocs.length > 0) {
      await Review.insertMany(reviewDocs);
    }

    await recalculateRatings();

    if (notificationDocs.length > 0) {
      await Notification.insertMany(notificationDocs);
    }

    console.log(
      `Seeded ${createdUsers.length} users, ${createdDestinations.length} destinations, ` +
        `${createdPackages.length} packages, ${createdBookings.length} bookings, ` +
        `and ${reviewDocs.length} reviews.`
    );
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
};

seedDatabase();
