import { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import Button from '../../components/ui/Button.jsx';
import { Pagination } from '../../components/ui/Feedback.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { formatDate } from '../../utils/format.js';
import { listAdminReviews, toggleHideReview } from '../../services/api.js';
import { deleteReview } from '../../services/api.js';

const ManageReviews = () => {
  const [page, setPage] = useState(1);
  const [reviews, setReviews] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listAdminReviews({ page, limit: 12 });
      setReviews(res.data.reviews || []);
      setMeta(res.meta || null);
    } catch (err) {
      showToast(err.message || 'Failed to load reviews', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, showToast]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleToggleHide = async (rev) => {
    try {
      await toggleHideReview(rev._id, !rev.isHidden);
      showToast(rev.isHidden ? 'Review is now visible' : 'Review hidden', 'success');
      await loadReviews();
    } catch (err) {
      showToast(err.message || 'Failed to update review', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Permanently delete this review?')) return;
    try {
      await deleteReview(id);
      showToast('Review deleted', 'info');
      await loadReviews();
    } catch (err) {
      showToast(err.message || 'Delete failed', 'error');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-ink dark:text-white">Moderate Reviews</h1>
          <p className="text-sm text-muted dark:text-slate-400">
            Hide or remove inappropriate reviews; ratings recalculate automatically.
          </p>
        </div>

        {loading ? (
          <Skeleton className="h-48 w-full" />
        ) : (
          <>
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev._id}
                  className="card flex flex-wrap items-start justify-between gap-4 p-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-bold text-ink dark:text-white">
                        {rev.userId?.name}
                      </span>
                      <span className="font-semibold text-accent-hover">★ {rev.rating}/5</span>
                      {rev.isHidden && (
                        <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-status-cancelled">
                          Hidden
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted dark:text-slate-400">
                      {rev.packageId?.title} ({rev.destinationId?.name}) • {formatDate(rev.createdAt)}
                    </p>
                    {rev.title && (
                      <p className="text-sm font-semibold text-ink dark:text-slate-100">
                        {rev.title}
                      </p>
                    )}
                    <p className="text-sm text-muted dark:text-slate-300">{rev.comment}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => handleToggleHide(rev)}>
                      {rev.isHidden ? 'Unhide' : 'Hide'}
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => handleDelete(rev._id)}>
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <Pagination
              page={meta?.page || 1}
              totalPages={meta?.totalPages || 1}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ManageReviews;
