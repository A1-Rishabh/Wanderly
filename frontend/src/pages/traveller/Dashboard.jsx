import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import BookingCard from '../../components/booking/BookingCard.jsx';
import Button from '../../components/ui/Button.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import {
  CalendarIcon,
  HeartIcon,
  MapPinIcon,
  StarIcon,
  TicketIcon,
} from '../../components/ui/Icons.jsx';
import { useAuth } from '../../hooks/index.js';
import { formatDate } from '../../utils/format.js';
import { listMyBookings } from '../../services/api.js';
import { listSavedDestinations } from '../../services/api.js';
import { listTrips } from '../../services/api.js';
import { listMyReviews } from '../../services/api.js';

const daysUntil = (dateStr) => {
  if (!dateStr) return null;
  const diff = Math.ceil((new Date(dateStr).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  return diff >= 0 ? diff : null;
};

const TravellerDashboard = () => {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [saved, setSaved] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [bookingTotal, setBookingTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      listTrips(),
      listSavedDestinations(),
      listMyBookings({ limit: 5 }),
      listMyReviews(),
    ])
      .then(([tripsRes, savedRes, bookingsRes, reviewsRes]) => {
        setTrips(tripsRes.data.trips || []);
        setSaved(savedRes.data.saved || []);
        setBookings(bookingsRes.data.bookings || []);
        setBookingTotal(bookingsRes.meta?.total || bookingsRes.data.bookings?.length || 0);
        setReviews(reviewsRes.data.reviews || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const upcomingBooking = bookings.find(
    (b) => (b.status === 'Confirmed' || b.status === 'Pending') && daysUntil(b.startDate) !== null
  );
  const activeCount = bookings.filter((b) => b.status === 'Confirmed' || b.status === 'Pending').length;
  const countdownDays = upcomingBooking ? daysUntil(upcomingBooking.startDate) : null;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Welcome Header */}
        <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="flex items-center gap-4">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="h-14 w-14 rounded-2xl object-cover ring-2 ring-primary/20"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary font-heading text-xl font-extrabold text-white">
                {(user?.name || 'T').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                Traveller Workspace
              </p>
              <h1 className="text-2xl font-extrabold text-ink">Welcome back, {user?.name}</h1>
              <p className="mt-0.5 text-sm text-muted">
                Your itineraries, bookings, and curated Indian destinations in one place.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/destinations">
              <Button variant="outline">Explore India</Button>
            </Link>
            <Link to="/traveller/trips">
              <Button>+ Plan New Trip</Button>
            </Link>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Bookings"
            value={bookingTotal}
            subtext={`${activeCount} active / upcoming`}
            tone="primary"
            Icon={TicketIcon}
          />
          <StatCard
            label="Planned Trips"
            value={trips.length}
            subtext="Day-by-day itineraries"
            tone="completed"
            Icon={CalendarIcon}
          />
          <StatCard
            label="Saved Places"
            value={saved.length}
            subtext="Shortlisted destinations"
            tone="accent"
            Icon={HeartIcon}
          />
          <StatCard
            label="Reviews Shared"
            value={reviews.length}
            subtext="Verified stays & tours"
            tone="confirmed"
            Icon={StarIcon}
          />
        </div>

        {loading ? (
          <Skeleton className="h-56 w-full" />
        ) : (
          <>
            {/* Upcoming Journey Spotlight */}
            {upcomingBooking && (
              <div className="card relative overflow-hidden">
                <img
                  src={
                    upcomingBooking.packageId?.images?.[0] ||
                    upcomingBooking.destinationId?.coverImage
                  }
                  alt={upcomingBooking.packageId?.title}
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0B1220]/95 via-[#0B1220]/80 to-[#0B1220]/45" />
                <div className="relative flex flex-wrap items-center justify-between gap-4 p-6 text-white">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-accent px-3 py-0.5 text-xs font-bold text-slate-950">
                        Next Journey • In {countdownDays} day{countdownDays === 1 ? '' : 's'}
                      </span>
                      {upcomingBooking.packageId?.type && (
                        <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold uppercase backdrop-blur">
                          {upcomingBooking.packageId.type}
                        </span>
                      )}
                      <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-xs font-semibold backdrop-blur">
                        {upcomingBooking.bookingRef}
                      </span>
                    </div>
                    <h2 className="font-display text-2xl font-bold sm:text-3xl">
                      {upcomingBooking.packageId?.title}
                    </h2>
                    <p className="flex flex-wrap items-center gap-3 text-xs text-slate-200">
                      <span className="inline-flex items-center gap-1">
                        <MapPinIcon className="h-3.5 w-3.5 text-accent" />
                        {upcomingBooking.destinationId?.name}, {upcomingBooking.destinationId?.state}
                      </span>
                      <span>•</span>
                      <span>
                        {formatDate(upcomingBooking.startDate)} → {formatDate(upcomingBooking.endDate)}
                      </span>
                      <span>•</span>
                      <span>{upcomingBooking.travellerCount} traveller(s)</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link to="/traveller/bookings">
                      <Button variant="secondary" size="md">View Booking</Button>
                    </Link>
                    <Link to="/traveller/trips">
                      <Button
                        variant="outline"
                        className="border-white/30 bg-white/10 text-white hover:bg-white/20"
                      >
                        Open Planner
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Left 2 Columns: Bookings & Reviews */}
              <div className="min-w-0 space-y-6 lg:col-span-2">
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-ink">Recent Bookings</h2>
                    <Link to="/traveller/bookings" className="text-xs font-bold text-primary hover:underline">
                      View All →
                    </Link>
                  </div>
                  {bookings.length === 0 ? (
                    <div className="card p-6 text-center text-sm text-muted">
                      No bookings yet.{' '}
                      <Link to="/packages" className="font-semibold text-primary hover:underline">
                        Browse packages
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {bookings.slice(0, 3).map((booking) => (
                        <BookingCard
                          key={booking._id}
                          booking={booking}
                          actions={
                            <Link to="/traveller/bookings">
                              <Button size="sm" variant="outline">View Details</Button>
                            </Link>
                          }
                        />
                      ))}
                    </div>
                  )}
                </section>

                <section className="space-y-3">
                  <h2 className="text-lg font-bold text-ink">Your Reviews ({reviews.length})</h2>
                  {reviews.length === 0 ? (
                    <div className="card p-5 text-sm text-muted">
                      Complete a trip to share your first verified review!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {reviews.slice(0, 4).map((rev) => (
                        <div key={rev._id} className="card space-y-2 p-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-heading text-sm font-bold text-ink">
                              {rev.packageId?.title || rev.destinationId?.name}
                            </span>
                            <span className="inline-flex shrink-0 items-center gap-0.5 text-amber-400">
                              {Array.from({ length: rev.rating }).map((_, i) => (
                                <StarIcon key={i} className="h-3.5 w-3.5" />
                              ))}
                            </span>
                          </div>
                          <p className="line-clamp-2 text-xs text-muted">{rev.comment || rev.title}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Right Column: Planned Trips + 2x2 Saved Places Gallery */}
              <aside className="min-w-0 space-y-6">
                <div className="card space-y-3 p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-heading text-base font-bold text-ink">Planned Trips</h2>
                    <Link to="/traveller/trips" className="text-xs font-bold text-primary hover:underline">
                      Open →
                    </Link>
                  </div>
                  {trips.length === 0 ? (
                    <p className="text-xs text-muted">No trips created yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {trips.slice(0, 3).map((t) => (
                        <Link
                          key={t._id}
                          to={`/traveller/trips?tripId=${t._id}`}
                          className="flex items-center justify-between gap-2 rounded-xl border border-subtle-border bg-canvas p-3 text-xs transition-colors hover:border-primary/50"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold text-ink">{t.title}</p>
                            <p className="truncate text-muted">
                              {t.destinationId?.name} • {formatDate(t.startDate)}
                              {t.packageId?.type ? ` • ${t.packageId.type.toUpperCase()}` : ''}
                            </p>
                          </div>
                          <span className="ml-2 shrink-0 rounded-full bg-primary/10 px-2 py-0.5 font-semibold capitalize text-primary">
                            {t.status}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <div className="card space-y-3 p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-heading text-base font-bold text-ink">Saved Places</h2>
                    <Link to="/traveller/saved" className="text-xs font-bold text-primary hover:underline">
                      View all →
                    </Link>
                  </div>
                  {saved.length === 0 ? (
                    <p className="text-xs text-muted">No saved destinations yet.</p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      {saved.slice(0, 4).map((s) => (
                        <Link
                          key={s._id}
                          to={`/destinations/${s.destinationId?.slug}`}
                          className="group relative h-24 overflow-hidden rounded-xl"
                        >
                          <img
                            src={s.destinationId?.coverImage}
                            alt={s.destinationId?.name}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                          <div className="absolute bottom-2 left-2 right-2 text-white">
                            <p className="truncate text-xs font-bold">{s.destinationId?.name}</p>
                            <p className="truncate text-[10px] text-slate-200">{s.destinationId?.state}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </aside>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default TravellerDashboard;
