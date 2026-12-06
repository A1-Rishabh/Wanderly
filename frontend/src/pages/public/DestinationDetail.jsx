import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Navbar from '../../components/layout/Navbar.jsx';
import Footer from '../../components/layout/Footer.jsx';
import PackageCard from '../../components/packages/PackageCard.jsx';
import Button from '../../components/ui/Button.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import { ErrorState } from '../../components/ui/Feedback.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { useAuth } from '../../hooks/index.js';
import { formatCurrency } from '../../utils/format.js';
import { formatDate } from '../../utils/format.js';
import {
  getDestinationDetail,
  getDestinationReviews,
} from '../../services/api.js';
import {
  listSavedDestinations,
  saveDestination,
  unsaveDestination,
} from '../../services/api.js';

const DestinationDetail = () => {
  const { idOrSlug } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [destination, setDestination] = useState(null);
  const [packages, setPackages] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [isSaved, setIsSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getDestinationDetail(idOrSlug)
      .then(async (res) => {
        if (!active) return;
        const dest = res.data.destination;
        setDestination(dest);
        setPackages(res.data.packages || []);

        const revRes = await getDestinationReviews(dest._id);
        if (active) setReviews(revRes.data.reviews || []);

        if (user?.role === 'traveller') {
          const savedRes = await listSavedDestinations();
          if (active) {
            setIsSaved(
              (savedRes.data.saved || []).some((s) => s.destinationId?._id === dest._id)
            );
          }
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Destination not found');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [idOrSlug, user]);

  const handleToggleSave = async () => {
    if (!destination) return;
    try {
      if (isSaved) {
        await unsaveDestination(destination._id);
        setIsSaved(false);
        showToast('Removed from saved destinations', 'info');
      } else {
        await saveDestination(destination._id);
        setIsSaved(true);
        showToast('Destination saved!', 'success');
      }
    } catch (err) {
      showToast(err.message || 'Could not update saved state', 'error');
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-[1600px] flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-72 w-full" />
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : error || !destination ? (
          <ErrorState message={error || 'Destination not found'} />
        ) : (
          <>
            <div className="card overflow-hidden">
              <div className="relative h-72 sm:h-96">
                <img
                  src={destination.coverImage}
                  alt={destination.name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/20 to-transparent" />
                <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-end justify-between gap-4 text-white">
                  <div>
                    <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur">
                      {destination.state} • {destination.region} India
                    </span>
                    <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
                      {destination.name}
                    </h1>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {user?.role === 'traveller' && (
                      <>
                        <Button
                          variant={isSaved ? 'secondary' : 'outline'}
                          onClick={handleToggleSave}
                        >
                          {isSaved ? 'Saved ✓' : 'Save Destination'}
                        </Button>
                        <Link to={`/traveller/trips?destinationId=${destination._id}`}>
                          <Button>Plan a Trip Here</Button>
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-3">
                <div className="space-y-4 lg:col-span-2">
                  <p className="text-base leading-relaxed text-ink dark:text-slate-200">
                    {destination.description}
                  </p>
                  {destination.highlights?.length > 0 && (
                    <div>
                      <h2 className="text-sm font-semibold uppercase tracking-wider text-muted dark:text-slate-400">
                        Top Highlights
                      </h2>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {destination.highlights.map((item) => (
                          <span
                            key={item}
                            className="rounded-lg bg-slate-bg px-3 py-1 text-xs font-medium text-ink dark:bg-slate-800 dark:text-slate-200"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-3 rounded-xl bg-slate-bg p-4 text-sm dark:bg-slate-800/60">
                  <div className="flex justify-between">
                    <span className="text-muted dark:text-slate-400">Rating</span>
                    <span className="font-semibold text-accent-hover">
                      ★ {destination.avgRating || 'New'} ({destination.reviewCount || 0})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted dark:text-slate-400">Avg Budget/Day</span>
                    <span className="font-semibold text-ink dark:text-white">
                      {formatCurrency(destination.avgBudgetPerDay)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted dark:text-slate-400">Best Time</span>
                    <span className="font-semibold text-ink dark:text-white">
                      {destination.bestTimeToVisit || 'Year-round'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1 pt-2">
                    {(destination.categories || []).map((c) => (
                      <span
                        key={c}
                        className="rounded-md bg-white px-2 py-0.5 text-xs font-medium text-primary dark:bg-slate-900"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold text-ink dark:text-white">
                Packages in {destination.name} ({packages.length})
              </h2>
              {packages.length === 0 ? (
                <p className="text-sm text-muted dark:text-slate-400">
                  No published packages available for this destination yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {packages.map((pkg) => (
                    <PackageCard key={pkg._id} pkg={{ ...pkg, destinationId: destination }} />
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold text-ink dark:text-white">
                Traveller Reviews ({reviews.length})
              </h2>
              {reviews.length === 0 ? (
                <p className="text-sm text-muted dark:text-slate-400">
                  No reviews yet for {destination.name}.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {reviews.map((rev) => (
                    <div key={rev._id} className="card space-y-2 p-4">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-ink dark:text-white">
                          {rev.userId?.name || 'Traveller'}
                        </span>
                        <span className="text-xs font-semibold text-accent-hover">
                          ★ {rev.rating}/5
                        </span>
                      </div>
                      {rev.title && (
                        <p className="text-sm font-semibold text-ink dark:text-slate-100">
                          {rev.title}
                        </p>
                      )}
                      <p className="text-sm text-muted dark:text-slate-300">{rev.comment}</p>
                      <p className="text-xs text-muted dark:text-slate-400">
                        {rev.packageId?.title} • {formatDate(rev.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default DestinationDetail;
