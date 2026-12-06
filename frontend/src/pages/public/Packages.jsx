import { useCallback, useEffect, useState } from 'react';
import Navbar from '../../components/layout/Navbar.jsx';
import Footer from '../../components/layout/Footer.jsx';
import PackageCard from '../../components/packages/PackageCard.jsx';
import { PackageFilters } from '../../components/packages/PackageCard.jsx';
import { Pagination } from '../../components/ui/Feedback.jsx';
import { EmptyState } from '../../components/ui/Feedback.jsx';
import { ErrorState } from '../../components/ui/Feedback.jsx';
import { CardSkeleton } from '../../components/ui/Feedback.jsx';
import { useDebounce } from '../../hooks/index.js';
import { listDestinations } from '../../services/api.js';
import { listPackages } from '../../services/api.js';

const Packages = () => {
  const [filters, setFilters] = useState({
    q: '',
    destinationId: '',
    type: '',
    maxPrice: '',
    sort: 'rating',
  });
  const [page, setPage] = useState(1);
  const [packages, setPackages] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const debouncedQ = useDebounce(filters.q, 300);

  useEffect(() => {
    listDestinations({ limit: 50 })
      .then((res) => setDestinations(res.data.destinations || []))
      .catch(() => {});
  }, []);

  const loadPackages = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page,
        limit: 9,
        ...(debouncedQ ? { q: debouncedQ } : {}),
        ...(filters.destinationId ? { destinationId: filters.destinationId } : {}),
        ...(filters.type ? { type: filters.type } : {}),
        ...(filters.maxPrice ? { maxPrice: filters.maxPrice } : {}),
        ...(filters.sort ? { sort: filters.sort } : {}),
      };
      const res = await listPackages(params);
      setPackages(res.data.packages || []);
      setMeta(res.meta || null);
    } catch (err) {
      setError(err.message || 'Failed to load packages');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedQ, filters.destinationId, filters.type, filters.maxPrice, filters.sort]);

  useEffect(() => {
    loadPackages();
  }, [loadPackages]);

  const handleChange = (field, value) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-[1600px] flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div>
          <h1 className="text-3xl font-bold text-ink dark:text-white">Tours, Stays & Activities</h1>
          <p className="mt-1 text-sm text-muted dark:text-slate-400">
            Browse verified packages across India with transparent INR pricing and live date availability.
          </p>
        </div>

        <PackageFilters
          filters={filters}
          destinations={destinations}
          onChange={handleChange}
          onReset={() => {
            setPage(1);
            setFilters({ q: '', destinationId: '', type: '', maxPrice: '', sort: 'rating' });
          }}
        />

        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => <CardSkeleton key={i} />)}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={loadPackages} />
        ) : packages.length === 0 ? (
          <EmptyState
            title="No packages found"
            description="Try adjusting your price ceiling, type, or destination."
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {packages.map((pkg) => (
                <PackageCard key={pkg._id} pkg={pkg} />
              ))}
            </div>
            <Pagination
              page={meta?.page || 1}
              totalPages={meta?.totalPages || 1}
              onPageChange={setPage}
            />
          </>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Packages;
