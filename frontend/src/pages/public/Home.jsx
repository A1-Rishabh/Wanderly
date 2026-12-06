import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../../components/layout/Navbar.jsx';
import Footer from '../../components/layout/Footer.jsx';
import { CardSkeleton } from '../../components/ui/Feedback.jsx';
import { ArrowRightIcon, CheckIcon, SearchIcon, StarIcon } from '../../components/ui/Icons.jsx';
import PackageCard from '../../components/packages/PackageCard.jsx';
import { formatCurrency } from '../../utils/format.js';
import { useAuth } from '../../hooks/index.js';
import { getFeaturedDestinations } from '../../services/api.js';
import { listPackages } from '../../services/api.js';

const MOODS = [
  { name: 'Heritage', desc: 'Royal forts & palaces' },
  { name: 'Beach', desc: 'Shores & islands' },
  { name: 'Hill Station', desc: 'Misty tea & peaks' },
  { name: 'Spiritual', desc: 'Ghats & retreats' },
  { name: 'Adventure', desc: 'Passes & rapids' },
  { name: 'Nature', desc: 'Lakes & backwaters' },
];

const KEY_FEATURES = [
  'Multi-Role Access (Traveller / Provider / Admin)',
  'Trip Planner with Day-wise Itinerary',
  'Atomic Booking Engine with Live Seat Check',
  'Online Payment (UPI, Card, Netbanking)',
  'Verified Traveller Reviews & Ratings',
  'Curated Indian Destinations & INR Pricing',
];

const ROLE_HOME = {
  traveller: '/traveller/trips',
  provider: '/provider/dashboard',
  admin: '/admin/dashboard',
};

const Home = () => {
  const { user, isAuthenticated } = useAuth();
  const [query, setQuery] = useState('');
  const [featured, setFeatured] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      getFeaturedDestinations().then((r) => setFeatured(r.data.destinations || [])),
      listPackages({ limit: 6, sort: 'rating' }).then((r) => setPackages(r.data.packages || [])),
    ])
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(query.trim() ? `/destinations?q=${encodeURIComponent(query.trim())}` : '/destinations');
  };

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-clip">
      <Navbar />
      <main className="flex-1">
        {/* Dual-theme editorial Hero */}
        <section className="relative overflow-hidden border-b border-subtle-border">
          {/* Light Mode Backdrop */}
          <img
            src="https://images.unsplash.com/photo-1595658658481-d53d3f999875?auto=format&fit=crop&w=1600&q=80"
            alt="Udaipur Palace"
            className="absolute inset-0 h-full w-full object-cover dark:hidden"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#F8F7F2]/95 via-[#F8F7F2]/80 to-[#F8F7F2]/15 dark:hidden" />

          {/* Dark Mode Backdrop */}
          <img
            src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=80"
            alt="Himalayan twilight"
            className="absolute inset-0 hidden h-full w-full object-cover dark:block"
          />
          <div className="absolute inset-0 hidden bg-gradient-to-r from-[#0B1220]/95 via-[#0B1220]/75 to-[#0B1220]/25 dark:block" />

          <div className="relative mx-auto max-w-[1600px] px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="max-w-2xl">
              <h1 className="font-display text-4xl font-bold leading-[1.12] text-ink sm:text-6xl">
                Your Next{' '}
                <span className="text-primary dark:text-accent">Journey</span>{' '}
                Starts Here
              </h1>
              <p className="mt-4 text-base text-muted sm:text-lg">
                Discover India. Plan your trip. Create memories.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <form
                  onSubmit={handleSearch}
                  className="flex flex-1 items-center gap-2 rounded-full border border-subtle-border bg-surface p-1.5 shadow-lg"
                >
                  <div className="flex flex-1 items-center gap-2.5 pl-4">
                    <SearchIcon className="h-4 w-4 shrink-0 text-muted" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search destinations..."
                      className="w-full bg-transparent py-2 text-sm text-ink placeholder:text-muted focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    aria-label="Search destinations"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-white transition-transform hover:scale-105 hover:bg-primary-hover dark:bg-accent dark:text-slate-950 dark:hover:bg-accent-hover"
                  >
                    <ArrowRightIcon className="h-4 w-4" />
                  </button>
                </form>

                <Link
                  to={isAuthenticated ? ROLE_HOME[user?.role] || '/destinations' : '/register'}
                  className="inline-flex shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-primary px-7 py-3.5 text-base font-bold text-white shadow-lg transition-all hover:scale-[1.02] hover:bg-primary-hover dark:bg-accent dark:text-slate-950 dark:hover:bg-accent-hover"
                >
                  <span>Get Started</span>
                  <ArrowRightIcon className="h-5 w-5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Popular Destinations — 4-column editorial strip */}
        <section className="mx-auto max-w-[1600px] px-4 py-10 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="h-5 w-1 rounded-full bg-accent" />
              <h2 className="font-heading text-xl font-bold text-ink sm:text-2xl">
                Popular Destinations
              </h2>
            </div>
            <Link to="/destinations" className="text-sm font-semibold text-primary hover:underline dark:text-accent">
              View all →
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => <CardSkeleton key={i} />)}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featured.slice(0, 4).map((dest) => (
                <Link
                  key={dest._id}
                  to={`/destinations/${dest.slug}`}
                  className="card card-hover group overflow-hidden"
                >
                  <div className="relative h-44 overflow-hidden">
                    <img
                      src={dest.coverImage}
                      alt={dest.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                  <div className="flex items-center justify-between p-4">
                    <div>
                      <h3 className="font-heading text-base font-bold text-ink group-hover:text-primary">
                        {dest.name}
                      </h3>
                      <p className="text-xs font-semibold text-muted">
                        Avg Budget {formatCurrency(dest.avgBudgetPerDay)}/day
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-ink">
                      <StarIcon className="h-3.5 w-3.5 text-amber-400" />
                      {dest.avgRating || 'New'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Travel Mood Chips */}
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {MOODS.map((m) => (
              <Link
                key={m.name}
                to={`/destinations?category=${encodeURIComponent(m.name)}`}
                className="card card-hover p-3.5"
              >
                <p className="font-heading text-sm font-bold text-primary">{m.name}</p>
                <p className="mt-0.5 text-xs text-muted">{m.desc}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* Curated Packages */}
        <section className="border-y border-subtle-border bg-surface/60 py-10">
          <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="h-5 w-1 rounded-full bg-primary" />
                <h2 className="font-heading text-xl font-bold text-ink sm:text-2xl">
                  Curated Tours, Hotels & Activities
                </h2>
              </div>
              <Link to="/packages" className="text-sm font-semibold text-primary hover:underline dark:text-accent">
                Browse all →
              </Link>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((i) => <CardSkeleton key={i} />)}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {packages.slice(0, 6).map((pkg) => (
                  <PackageCard key={pkg._id} pkg={pkg} />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Key Features Summary Strip */}
        <section className="mx-auto max-w-[1600px] px-4 py-10 sm:px-6 lg:px-8">
          <div className="card p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-subtle-border pb-4">
              <div>
                <h2 className="font-heading text-xl font-bold text-ink">
                  Built for Seamless Indian Travel
                </h2>
                <p className="text-sm text-muted">
                  Everything from discovery and day-by-day planning to verified bookings.
                </p>
              </div>
              <Link
                to={
                  !isAuthenticated
                    ? '/register'
                    : user?.role === 'provider'
                    ? '/provider/dashboard'
                    : user?.role === 'admin'
                    ? '/packages'
                    : '/traveller/trips'
                }
              >
                <span className="inline-flex rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary-hover dark:bg-accent dark:text-slate-950">
                  {!isAuthenticated
                    ? 'Start Planning Free'
                    : user?.role === 'provider'
                    ? 'Open Dashboard'
                    : user?.role === 'admin'
                    ? 'Browse Packages'
                    : 'Open Trip Planner'}
                </span>
              </Link>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {KEY_FEATURES.map((feat) => (
                <div key={feat} className="flex items-center gap-2.5 text-sm text-ink">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <CheckIcon className="h-3.5 w-3.5" />
                  </span>
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Home;
