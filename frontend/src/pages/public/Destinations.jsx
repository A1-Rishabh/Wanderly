import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Navbar from '../../components/layout/Navbar.jsx';
import Footer from '../../components/layout/Footer.jsx';
import DestinationCard from '../../components/destinations/DestinationCard.jsx';
import { DestinationFilters } from '../../components/destinations/DestinationCard.jsx';
import { Pagination } from '../../components/ui/Feedback.jsx';
import { EmptyState } from '../../components/ui/Feedback.jsx';
import { ErrorState } from '../../components/ui/Feedback.jsx';
import { CardSkeleton } from '../../components/ui/Feedback.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { useAuth } from '../../hooks/index.js';
import { useDebounce } from '../../hooks/index.js';
import { listDestinations } from '../../services/api.js';
import {
  listSavedDestinations,
  saveDestination,
  unsaveDestination,
} from '../../services/api.js';

const Destinations = () => {
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    region: searchParams.get('region') || '',
    category: searchParams.get('category') || '',
    season: searchParams.get('season') || '',
    sort: '',
  });
  const [page, setPage] = useState(1);
  const [destinations, setDestinations] = useState([]);
  const [meta, setMeta] = useState(null);
  const [savedIds, setSavedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const debouncedQ = useDebounce(filters.q, 300);
  const { user } = useAuth();
  const { showToast } = useToast();

  useEffect(() => {
    setLoading(true);
    setError('');
    listDestinations({
      page,
      limit: 9,
      ...(debouncedQ ? { q: debouncedQ } : {}),
      ...(filters.region ? { region: filters.region } : {}),
      ...(filters.category ? { category: filters.category } : {}),
      ...(filters.season ? { season: filters.season } : {}),
      ...(filters.sort ? { sort: filters.sort } : {}),
    })
      .then((res) => {
        setDestinations(res.data.destinations || []);
        setMeta(res.meta || null);
      })
      .catch((err) => setError(err.message || 'Failed to load destinations'))
      .finally(() => setLoading(false));
  }, [page, debouncedQ, filters.region, filters.category, filters.season, filters.sort, reloadTick]);

  useEffect(() => {
    if (user?.role === 'traveller') {
      listSavedDestinations()
        .then((res) => setSavedIds(new Set((res.data.saved || []).map((s) => s.destinationId?._id))))
        .catch(() => {});
    }
  }, [user]);

  const handleFilterChange = (field, value) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleToggleSave = async (destinationId, isSaved) => {
    try {
      if (isSaved) {
        await unsaveDestination(destinationId);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(destinationId);
          return next;
        });
        showToast('Removed from saved destinations', 'info');
      } else {
        await saveDestination(destinationId);
        setSavedIds((prev) => new Set(prev).add(destinationId));
        showToast('Destination saved!', 'success');
      }
    } catch (err) {
      showToast(err.message || 'Action failed', 'error');
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-[1600px] flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-3xl font-extrabold text-ink dark:text-white">Explore Destinations</h1>
            <p className="mt-1 text-sm text-muted dark:text-slate-400">
              Discover curated places across India by region, mood, and season.
            </p>
          </div>
          {meta && (
            <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-muted shadow-sm dark:bg-slate-900 dark:text-slate-300">
              {meta.total} destination{meta.total === 1 ? '' : 's'} found
            </span>
          )}
        </div>

        <DestinationFilters
          filters={filters}
          onChange={handleFilterChange}
          onReset={() => {
            setPage(1);
            setFilters({ q: '', region: '', category: '', season: '', sort: '' });
          }}
        />

        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => <CardSkeleton key={i} />)}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => setReloadTick((n) => n + 1)} />
        ) : destinations.length === 0 ? (
          <EmptyState
            title="No destinations match your filters"
            description="Try clearing a filter or searching another state or city."
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {destinations.map((dest) => (
                <DestinationCard
                  key={dest._id}
                  destination={dest}
                  isSaved={savedIds.has(dest._id)}
                  onToggleSave={user?.role === 'traveller' ? handleToggleSave : undefined}
                />
              ))}
            </div>
            <Pagination page={meta?.page || 1} totalPages={meta?.totalPages || 1} onPageChange={setPage} />
          </>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Destinations;
