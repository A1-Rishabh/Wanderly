import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import DestinationCard from '../../components/destinations/DestinationCard.jsx';
import { EmptyState } from '../../components/ui/Feedback.jsx';
import Button from '../../components/ui/Button.jsx';
import { CardSkeleton } from '../../components/ui/Feedback.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { listSavedDestinations, unsaveDestination } from '../../services/api.js';

const SavedDestinations = () => {
  const [saved, setSaved] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    listSavedDestinations()
      .then((res) => setSaved(res.data.saved || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleUnsave = async (destinationId) => {
    try {
      await unsaveDestination(destinationId);
      setSaved((prev) => prev.filter((item) => item.destinationId?._id !== destinationId));
      showToast('Destination removed from saved list', 'info');
    } catch (err) {
      showToast(err.message || 'Could not remove destination', 'error');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-ink dark:text-white">Saved Destinations</h1>
            <p className="text-sm text-muted dark:text-slate-400">
              Your wishlist of places across India.
            </p>
          </div>
          <Link to="/destinations">
            <Button variant="outline">Browse More</Button>
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {[1, 2].map((i) => <CardSkeleton key={i} />)}
          </div>
        ) : saved.length === 0 ? (
          <EmptyState
            title="No saved destinations yet"
            description="Bookmark destinations while browsing so you can plan trips later."
            action={
              <Link to="/destinations">
                <Button>Explore Destinations</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {saved
              .filter((item) => item.destinationId)
              .map((item) => (
                <DestinationCard
                  key={item._id}
                  destination={item.destinationId}
                  isSaved
                  onToggleSave={handleUnsave}
                />
              ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default SavedDestinations;
