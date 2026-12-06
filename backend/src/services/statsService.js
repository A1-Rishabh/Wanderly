import { Booking, Destination, Package, Review, User } from '../models/index.js';

export const getProviderStats = async (providerId) => {
  const [packagesByStatus, bookingsByStatus, earningsAgg] = await Promise.all([
    Package.aggregate([
      { $match: { providerId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      { $match: { providerId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      {
        $match: {
          providerId,
          status: { $in: ['Pending', 'Confirmed', 'Completed'] },
          'payment.status': 'Paid',
        },
      },
      { $group: { _id: null, totalEarnings: { $sum: '$price.total' }, count: { $sum: 1 } } },
    ]),
  ]);

  const packagesSummary = { total: 0, published: 0, draft: 0, unpublished: 0 };
  for (const row of packagesByStatus) {
    packagesSummary[row._id] = row.count;
    packagesSummary.total += row.count;
  }

  const bookingsSummary = {
    total: 0,
    Pending: 0,
    Confirmed: 0,
    Completed: 0,
    Cancelled: 0,
    Rejected: 0,
  };
  for (const row of bookingsByStatus) {
    bookingsSummary[row._id] = row.count;
    bookingsSummary.total += row.count;
  }

  return {
    packages: packagesSummary,
    bookings: bookingsSummary,
    testEarnings: earningsAgg[0]?.totalEarnings || 0,
  };
};

export const getAdminStats = async () => {
  const [
    totalUsers,
    pendingProviders,
    totalDestinations,
    totalPackages,
    totalReviews,
    bookingsByStatus,
    revenueAgg,
    topDestinations,
    monthlyBookings,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: 'provider', 'providerProfile.verificationStatus': 'pending' }),
    Destination.countDocuments({}),
    Package.countDocuments({}),
    Review.countDocuments({}),
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Booking.aggregate([
      {
        $match: {
          status: { $in: ['Pending', 'Confirmed', 'Completed'] },
          'payment.status': 'Paid',
        },
      },
      { $group: { _id: null, totalRevenue: { $sum: '$price.total' } } },
    ]),
    Booking.aggregate([
      { $match: { status: { $ne: 'Rejected' } } },
      {
        $group: {
          _id: '$destinationId',
          bookings: { $sum: 1 },
          revenue: { $sum: '$price.total' },
        },
      },
      { $sort: { bookings: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'destinations',
          localField: '_id',
          foreignField: '_id',
          as: 'destination',
        },
      },
      { $unwind: '$destination' },
      {
        $project: {
          _id: 1,
          name: '$destination.name',
          state: '$destination.state',
          bookings: 1,
          revenue: 1,
        },
      },
    ]),
    Booking.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$startDate' },
            month: { $month: '$startDate' },
          },
          count: { $sum: 1 },
          revenue: { $sum: '$price.total' },
        },
      },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
      { $limit: 12 },
    ]),
  ]);

  const bookingCounts = {
    total: 0,
    Pending: 0,
    Confirmed: 0,
    Completed: 0,
    Cancelled: 0,
    Rejected: 0,
  };
  for (const row of bookingsByStatus) {
    bookingCounts[row._id] = row.count;
    bookingCounts.total += row.count;
  }

  return {
    totalUsers,
    pendingProviders,
    totalDestinations,
    totalPackages,
    totalReviews,
    totalBookings: bookingCounts.total,
    bookingsByStatus: bookingCounts,
    testRevenue: revenueAgg[0]?.totalRevenue || 0,
    topDestinations,
    monthlyBookings: monthlyBookings.map((m) => ({
      month: `${m._id.year}-${String(m._id.month).padStart(2, '0')}`,
      count: m.count,
      revenue: m.revenue,
    })),
  };
};

export const getPublicStats = async () => {
  const [destinations, packages, providers, bookings] = await Promise.all([
    Destination.countDocuments({ status: 'active' }),
    Package.countDocuments({ status: 'published' }),
    User.countDocuments({
      role: 'provider',
      isActive: true,
      'providerProfile.verificationStatus': 'approved',
    }),
    Booking.countDocuments({}),
  ]);

  return { destinations, packages, providers, bookings };
};
