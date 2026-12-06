import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import BookingCard from '../../components/booking/BookingCard.jsx';
import { BookingStatusBadge } from '../../components/booking/BookingCard.jsx';
import { PriceBreakdown } from '../../components/booking/BookingCard.jsx';
import Button from '../../components/ui/Button.jsx';
import Input, { Textarea } from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { Pagination } from '../../components/ui/Feedback.jsx';
import { EmptyState } from '../../components/ui/Feedback.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import { StarIcon } from '../../components/ui/Icons.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { formatDate } from '../../utils/format.js';
import { cancelBooking, listMyBookings } from '../../services/api.js';
import { createReview, deleteReview, updateReview } from '../../services/api.js';

const STATUS_TABS = ['', 'Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected'];

const MyBookings = () => {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [bookings, setBookings] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  const [detailTarget, setDetailTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [submitting, setSubmitting] = useState(false);

  const { showToast } = useToast();
  const reload = () => setReloadTick((n) => n + 1);

  useEffect(() => {
    setLoading(true);
    listMyBookings({ page, limit: 8, ...(status ? { status } : {}) })
      .then((res) => {
        setBookings(res.data.bookings || []);
        setMeta(res.meta || null);
      })
      .catch((err) => showToast(err.message || 'Failed to load bookings', 'error'))
      .finally(() => setLoading(false));
  }, [page, status, reloadTick, showToast]);

  const handleCancelConfirm = async (e) => {
    e.preventDefault();
    if (!cancelTarget) return;
    setSubmitting(true);
    try {
      await cancelBooking(cancelTarget._id, cancelReason);
      showToast('Booking cancelled and refund initiated', 'info');
      setCancelTarget(null);
      setCancelReason('');
      reload();
    } catch (err) {
      showToast(err.message || 'Could not cancel booking', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openReviewModal = (booking) => {
    setReviewTarget(booking);
    setReviewForm({
      rating: booking.review?.rating || 5,
      title: booking.review?.title || '',
      comment: booking.review?.comment || '',
    });
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setSubmitting(true);
    try {
      const payload = {
        rating: Number(reviewForm.rating),
        title: reviewForm.title,
        comment: reviewForm.comment,
      };
      if (reviewTarget.review) {
        await updateReview(reviewTarget.review._id, payload);
        showToast('Review updated!', 'success');
      } else {
        await createReview({ bookingId: reviewTarget._id, ...payload });
        showToast('Thank you for your review!', 'success');
      }
      setReviewTarget(null);
      reload();
    } catch (err) {
      showToast(err.message || 'Failed to submit review', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Delete your review permanently?')) return;
    try {
      await deleteReview(reviewId);
      showToast('Review deleted', 'info');
      reload();
    } catch (err) {
      showToast(err.message || 'Failed to delete review', 'error');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-ink">My Bookings</h1>
            <p className="text-sm text-muted">
              Track booking status, inspect receipts, cancel eligible trips, and review completed stays.
            </p>
          </div>
          <Link to="/packages">
            <Button>Book Another Trip</Button>
          </Link>
        </div>

        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab || 'all'}
              type="button"
              onClick={() => {
                setPage(1);
                setStatus(tab);
              }}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
                status === tab
                  ? 'bg-primary text-white shadow-sm'
                  : 'border border-subtle-border bg-surface text-muted hover:text-ink'
              }`}
            >
              {tab || 'All'}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-32 w-full" />)}
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState title="No bookings found" description="No bookings match the selected status filter." />
        ) : (
          <>
            <div className="space-y-4">
              {bookings.map((booking) => (
                <BookingCard
                  key={booking._id}
                  booking={booking}
                  actions={
                    <>
                      <Button size="sm" variant="outline" onClick={() => setDetailTarget(booking)}>
                        View Details
                      </Button>
                      {booking.tripId && (
                        <Link to={`/traveller/trips?tripId=${booking.tripId}`}>
                          <Button size="sm" variant="secondary">View Trip Plan</Button>
                        </Link>
                      )}
                      {(booking.status === 'Pending' || booking.status === 'Confirmed') && (
                        <Button size="sm" variant="danger" onClick={() => setCancelTarget(booking)}>
                          Cancel
                        </Button>
                      )}
                      {booking.status === 'Completed' && (
                        <>
                          <Button size="sm" onClick={() => openReviewModal(booking)}>
                            {booking.review ? 'Edit Review' : 'Write Review'}
                          </Button>
                          {booking.review && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteReview(booking.review._id)}
                            >
                              Delete Review
                            </Button>
                          )}
                        </>
                      )}
                    </>
                  }
                />
              ))}
            </div>
            <Pagination page={meta?.page || 1} totalPages={meta?.totalPages || 1} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Booking Details Modal */}
      <Modal
        isOpen={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={`Booking Receipt • ${detailTarget?.bookingRef || ''}`}
        maxWidth="max-w-xl"
      >
        {detailTarget && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-heading text-base font-bold text-ink">
                  {detailTarget.packageId?.title}
                </h4>
                <p className="text-xs text-muted">
                  {detailTarget.destinationId?.name} • {formatDate(detailTarget.startDate)} →{' '}
                  {formatDate(detailTarget.endDate)}
                </p>
              </div>
              <BookingStatusBadge status={detailTarget.status} />
            </div>

            <div className="rounded-xl border border-subtle-border bg-canvas p-3.5">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Travellers</p>
              <ul className="mt-2 space-y-1 text-xs">
                {(detailTarget.travellers || []).map((t, idx) => (
                  <li key={idx} className="flex justify-between text-ink">
                    <span>{t.name}</span>
                    <span className="text-muted">{t.age} yrs</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-subtle-border bg-canvas p-3.5 text-xs space-y-1">
              <p className="font-bold uppercase tracking-wider text-muted">Payment Details</p>
              <p className="text-ink">
                Method:{' '}
                <strong>
                  {detailTarget.payment?.method?.toUpperCase()}
                  {detailTarget.payment?.detail ? ` (${detailTarget.payment.detail})` : ''}
                </strong>{' '}
                • Status: <strong>{detailTarget.payment?.status}</strong>
              </p>
              <p className="text-muted">Transaction ID: {detailTarget.payment?.transactionId}</p>
            </div>

            <PriceBreakdown price={detailTarget.price} travellerCount={detailTarget.travellerCount} />

            {detailTarget.statusHistory?.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">Timeline</p>
                <div className="space-y-1.5 border-l-2 border-primary/30 pl-3 text-xs">
                  {detailTarget.statusHistory.map((h, i) => (
                    <div key={i}>
                      <span className="font-bold text-ink">{h.status}</span>{' '}
                      <span className="text-muted">• {formatDate(h.at)}</span>
                      {h.note && <p className="text-muted">{h.note}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Cancel Modal */}
      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title={`Cancel Booking ${cancelTarget?.bookingRef || ''}`}
      >
        <form onSubmit={handleCancelConfirm} className="space-y-4">
          <p className="text-sm text-muted">
            Eligible bookings (at least 3 days before startDate) release reserved seats and mark the payment as Refunded.
          </p>
          <Input
            label="Reason for cancellation"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Change of plans"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCancelTarget(null)}>
              Keep Booking
            </Button>
            <Button type="submit" variant="danger" loading={submitting}>
              Confirm Cancellation
            </Button>
          </div>
        </form>
      </Modal>

      {/* Review Modal */}
      <Modal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={reviewTarget?.review ? 'Edit Review' : 'Review Your Trip'}
      >
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-ink">
              Your Rating ({reviewForm.rating}/5)
            </label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                  className="rounded-lg p-1.5 transition-transform hover:scale-110"
                >
                  <StarIcon
                    filled={star <= reviewForm.rating}
                    className={`h-7 w-7 ${
                      star <= reviewForm.rating ? 'text-amber-400' : 'text-slate-300 dark:text-slate-700'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <Input
            label="Headline"
            value={reviewForm.title}
            onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
            placeholder="Memorable trip!"
          />
          <Textarea
            label="Comment"
            rows={4}
            value={reviewForm.comment}
            onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReviewTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Save Review
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default MyBookings;
