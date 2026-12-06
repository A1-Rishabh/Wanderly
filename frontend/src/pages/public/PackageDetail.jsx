import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Navbar from '../../components/layout/Navbar.jsx';
import Footer from '../../components/layout/Footer.jsx';
import AvailabilityCalendar from '../../components/packages/AvailabilityCalendar.jsx';
import { PriceBreakdown } from '../../components/booking/BookingCard.jsx';
import Button from '../../components/ui/Button.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import { ErrorState } from '../../components/ui/Feedback.jsx';
import { CalendarIcon, CheckIcon, MapPinIcon, StarIcon } from '../../components/ui/Icons.jsx';
import { useAuth } from '../../hooks/index.js';
import { formatCurrency } from '../../utils/format.js';
import { formatDate } from '../../utils/format.js';
import { getPackageDetail, getPackageReviews } from '../../services/api.js';

const PackageDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [pkg, setPkg] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [seatsLeft, setSeatsLeft] = useState(0);
  const [travellersCount, setTravellersCount] = useState(2);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([getPackageDetail(id), getPackageReviews(id)])
      .then(([pkgRes, revRes]) => {
        if (!active) return;
        setPkg(pkgRes.data.package);
        setReviews(revRes.data.reviews || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Package not found');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleBookNow = () => {
    if (!user) return navigate('/login');
    navigate(
      `/traveller/checkout?packageId=${pkg._id}&startDate=${selectedDate}&travellers=${travellersCount}`
    );
  };

  const subtotal = (pkg?.pricePerPerson || 0) * travellersCount;
  const taxAmount = Math.round(subtotal * 0.05);
  const estimatedPrice = {
    pricePerPerson: pkg?.pricePerPerson || 0,
    subtotal,
    taxRate: 0.05,
    taxAmount,
    total: subtotal + taxAmount,
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-[1600px] flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-80 w-full" />
            <Skeleton className="h-10 w-1/2" />
          </div>
        ) : error || !pkg ? (
          <ErrorState message={error || 'Package not found'} />
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="min-w-0 space-y-6 lg:col-span-2">
              <div className="card overflow-hidden">
                <div className="relative h-72 sm:h-96">
                  <img
                    src={pkg.images?.[0] || pkg.destinationId?.coverImage}
                    alt={pkg.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <div className="absolute bottom-5 left-6 right-6 text-white">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-full bg-primary px-3 py-0.5 font-bold uppercase">
                        {pkg.type}
                      </span>
                      {pkg.type !== 'hotel' && pkg.difficulty && (
                        <span className="rounded-full bg-white/20 px-3 py-0.5 font-medium backdrop-blur">
                          {pkg.difficulty}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 rounded-full bg-black/50 px-3 py-0.5 font-semibold backdrop-blur">
                        <CalendarIcon className="h-3.5 w-3.5" />
                        {pkg.durationDays}D / {pkg.durationNights}N
                      </span>
                    </div>
                    <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{pkg.title}</h1>
                  </div>
                </div>

                <div className="space-y-4 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPinIcon className="h-4 w-4 text-primary" />
                      <Link
                        to={`/destinations/${pkg.destinationId?.slug}`}
                        className="font-semibold text-primary hover:underline"
                      >
                        {pkg.destinationId?.name}, {pkg.destinationId?.state}
                      </Link>
                      <span>•</span>
                      <span>
                        Hosted by{' '}
                        <strong className="text-ink dark:text-slate-200">
                          {pkg.providerId?.providerProfile?.businessName || pkg.providerId?.name}
                        </strong>
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-accent-hover">
                      <StarIcon className="h-4 w-4 text-amber-500" />
                      {pkg.avgRating || 'New'} ({pkg.reviewCount || 0} reviews)
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-ink dark:text-slate-200">
                    {pkg.description}
                  </p>

                  <div className="grid grid-cols-1 gap-3 rounded-xl border border-subtle-border bg-canvas p-4 text-xs sm:grid-cols-2">
                    <div>
                      <p className="font-bold uppercase tracking-wider text-muted">Location</p>
                      <p className="mt-0.5 font-semibold text-ink">
                        {pkg.location || `${pkg.destinationId?.name}, ${pkg.destinationId?.state}`}
                      </p>
                    </div>
                    {pkg.type === 'activity' && pkg.activityTiming && (
                      <div>
                        <p className="font-bold uppercase tracking-wider text-muted">Activity Timing</p>
                        <p className="mt-0.5 font-semibold text-primary">{pkg.activityTiming}</p>
                      </div>
                    )}
                    {pkg.type === 'tour' && pkg.travelTime && (
                      <div>
                        <p className="font-bold uppercase tracking-wider text-muted">Time to Reach</p>
                        <p className="mt-0.5 font-semibold text-primary">{pkg.travelTime}</p>
                      </div>
                    )}
                    {pkg.type === 'hotel' && pkg.checkInOut && (
                      <div>
                        <p className="font-bold uppercase tracking-wider text-muted">Check-in / Check-out</p>
                        <p className="mt-0.5 font-semibold text-primary">{pkg.checkInOut}</p>
                      </div>
                    )}
                  </div>

                  {pkg.type === 'hotel' && pkg.services?.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-muted">
                        Hotel Services Provided
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {pkg.services.map((svc, idx) => (
                          <span
                            key={idx}
                            className="rounded-full border border-subtle-border bg-canvas px-3 py-1 text-xs font-semibold text-ink"
                          >
                            {svc}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="card p-5">
                  <h2 className="font-heading text-base font-bold text-ink dark:text-white">
                    What's Included
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm text-muted dark:text-slate-300">
                    {(pkg.inclusions || []).map((inc, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-status-confirmed">
                          <CheckIcon className="h-3 w-3" />
                        </span>
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="card p-5">
                  <h2 className="font-heading text-base font-bold text-ink dark:text-white">
                    Not Included
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm text-muted dark:text-slate-300">
                    {(pkg.exclusions || []).map((exc, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-status-cancelled">
                          ×
                        </span>
                        <span>{exc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {pkg.itineraryOutline?.length > 0 && (
                <div className="card space-y-4 p-6">
                  <h2 className="font-heading text-lg font-bold text-ink dark:text-white">
                    Day-by-Day Outline
                  </h2>
                  <div className="relative space-y-4 border-l-2 border-primary/25 pl-5">
                    {pkg.itineraryOutline.map((step) => (
                      <div key={step.day} className="relative">
                        <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white bg-primary dark:border-slate-900" />
                        <p className="text-xs font-bold uppercase tracking-wider text-primary">
                          Day {step.day}
                        </p>
                        <p className="font-semibold text-ink dark:text-white">{step.title}</p>
                        <p className="mt-0.5 text-sm text-muted dark:text-slate-300">
                          {step.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="card space-y-4 p-6">
                <h2 className="font-heading text-lg font-bold text-ink dark:text-white">
                  Traveller Reviews ({reviews.length})
                </h2>
                {reviews.length === 0 ? (
                  <p className="text-sm text-muted dark:text-slate-400">No reviews yet.</p>
                ) : (
                  <div className="space-y-4">
                    {reviews.map((rev) => (
                      <div
                        key={rev._id}
                        className="border-b border-subtle-border pb-4 last:border-none dark:border-slate-800"
                      >
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-bold text-ink dark:text-white">
                            {rev.userId?.name || 'Traveller'}
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-accent-hover">
                            <StarIcon className="h-3.5 w-3.5 text-amber-500" />
                            {rev.rating}/5
                          </span>
                        </div>
                        {rev.title && (
                          <p className="mt-1 text-sm font-semibold text-ink dark:text-slate-100">
                            {rev.title}
                          </p>
                        )}
                        <p className="mt-1 text-sm text-muted dark:text-slate-300">{rev.comment}</p>
                        <p className="mt-1 text-xs text-muted dark:text-slate-500">
                          {formatDate(rev.createdAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <aside className="min-w-0 space-y-4">
              <div className="card sticky top-20 space-y-3.5 p-5 shadow-md">
                <div className="flex items-baseline justify-between border-b border-subtle-border pb-3 dark:border-slate-800">
                  <div>
                    <span className="font-heading text-3xl font-extrabold text-ink dark:text-white">
                      {formatCurrency(pkg.pricePerPerson)}
                    </span>
                    <span className="text-xs text-muted dark:text-slate-400"> / person</span>
                  </div>
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                    {pkg.durationDays}D / {pkg.durationNights}N
                  </span>
                </div>

                {user?.role === 'provider' || user?.role === 'admin' ? (
                  <div className="space-y-4">
                    <div className="space-y-2 rounded-xl bg-canvas p-4 text-sm border border-subtle-border">
                      <div className="flex justify-between gap-2">
                        <span className="text-muted">Package Type</span>
                        <span className="font-semibold capitalize text-ink">{pkg.type}</span>
                      </div>
                      {pkg.location && (
                        <div className="flex justify-between gap-2">
                          <span className="text-muted">Location</span>
                          <span className="font-semibold text-ink text-right">{pkg.location}</span>
                        </div>
                      )}
                      {pkg.type === 'activity' && pkg.activityTiming && (
                        <div className="flex justify-between gap-2">
                          <span className="text-muted">Timing</span>
                          <span className="font-semibold text-ink text-right">{pkg.activityTiming}</span>
                        </div>
                      )}
                      {pkg.type === 'tour' && pkg.travelTime && (
                        <div className="flex justify-between gap-2">
                          <span className="text-muted">Travel Time</span>
                          <span className="font-semibold text-ink text-right">{pkg.travelTime}</span>
                        </div>
                      )}
                      <div className="flex justify-between gap-2">
                        <span className="text-muted">Group Capacity</span>
                        <span className="font-semibold text-ink">{pkg.capacityPerDate} / date</span>
                      </div>
                      {pkg.type !== 'hotel' && pkg.difficulty && (
                        <div className="flex justify-between gap-2">
                          <span className="text-muted">Difficulty</span>
                          <span className="font-semibold text-ink">{pkg.difficulty}</span>
                        </div>
                      )}
                      <div className="flex justify-between gap-2">
                        <span className="text-muted">Available Window</span>
                        <span className="font-semibold text-ink text-right">
                          {formatDate(pkg.availableFrom)} – {formatDate(pkg.availableTo)}
                        </span>
                      </div>
                    </div>

                    <p className="rounded-xl bg-primary/10 px-3.5 py-2.5 text-xs font-medium text-primary">
                      View-only explore mode for {user.role} accounts. Booking and trip planning are disabled.
                    </p>

                    <div className="flex flex-col gap-2">
                      {user.role === 'provider' && pkg.providerId?._id === user._id && (
                        <Link to="/provider/packages">
                          <Button size="md" className="w-full">Manage in My Packages</Button>
                        </Link>
                      )}
                      <Link to="/packages">
                        <Button size="md" variant="outline" className="w-full">
                          Browse All Packages
                        </Button>
                      </Link>
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-muted dark:text-slate-400">
                        1. Pick a Start Date
                      </label>
                      <AvailabilityCalendar
                        packageId={pkg._id}
                        selectedDate={selectedDate}
                        onSelectDate={(date, seats) => {
                          setSelectedDate(date);
                          setSeatsLeft(seats);
                        }}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="travellersCount"
                        className="block text-xs font-bold uppercase tracking-wider text-muted dark:text-slate-400"
                      >
                        2. Number of Travellers
                      </label>
                      <input
                        id="travellersCount"
                        type="number"
                        min={1}
                        max={seatsLeft || pkg.capacityPerDate}
                        value={travellersCount}
                        onChange={(e) => setTravellersCount(Math.max(1, Number(e.target.value) || 1))}
                        className="input-field"
                      />
                      {selectedDate && (
                        <p className="text-xs font-semibold text-primary">
                          {selectedDate} • {seatsLeft} seats available
                        </p>
                      )}
                    </div>

                    <PriceBreakdown price={estimatedPrice} travellerCount={travellersCount} />

                    <Button
                      size="lg"
                      className="w-full"
                      disabled={!selectedDate || travellersCount > seatsLeft}
                      onClick={handleBookNow}
                    >
                      {selectedDate ? 'Continue to Checkout' : 'Select a Date First'}
                    </Button>
                  </>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default PackageDetail;
