import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import BookingCard from '../../components/booking/BookingCard.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { Pagination } from '../../components/ui/Feedback.jsx';
import { EmptyState } from '../../components/ui/Feedback.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import {
  completeBooking,
  confirmBooking,
  listProviderBookings,
  rejectBooking,
} from '../../services/api.js';

const STATUS_TABS = ['', 'Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected'];

const BookingRequests = () => {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [bookings, setBookings] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { showToast } = useToast();
  const reload = () => setReloadTick((n) => n + 1);

  useEffect(() => {
    setLoading(true);
    listProviderBookings({ page, limit: 10, ...(status ? { status } : {}) })
      .then((res) => {
        setBookings(res.data.bookings || []);
        setMeta(res.meta || null);
      })
      .catch((err) => showToast(err.message || 'Failed to load booking requests', 'error'))
      .finally(() => setLoading(false));
  }, [page, status, reloadTick, showToast]);

  const handleConfirm = async (id) => {
    try {
      await confirmBooking(id);
      showToast('Booking confirmed!', 'success');
      reload();
    } catch (err) {
      showToast(err.message || 'Could not confirm booking', 'error');
    }
  };

  const handleComplete = async (id) => {
    try {
      await completeBooking(id);
      showToast('Booking marked Completed', 'success');
      reload();
    } catch (err) {
      showToast(err.message || 'Could not complete booking', 'error');
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setSubmitting(true);
    try {
      await rejectBooking(rejectTarget._id, rejectReason);
      showToast('Booking rejected and refund initiated', 'info');
      setRejectTarget(null);
      setRejectReason('');
      reload();
    } catch (err) {
      showToast(err.message || 'Rejection failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Booking Requests</h1>
          <p className="text-sm text-muted">
            Confirm incoming traveller bookings, reject unavailable slots, or mark completed trips.
          </p>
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
          <Skeleton className="h-48 w-full" />
        ) : bookings.length === 0 ? (
          <EmptyState title="No booking requests" description="No bookings found for this filter." />
        ) : (
          <>
            <div className="space-y-4">
              {bookings.map((booking) => (
                <BookingCard
                  key={booking._id}
                  booking={booking}
                  actions={
                    <>
                      <span className="mr-auto text-xs text-muted">
                        Traveller: <strong className="text-ink">{booking.userId?.name}</strong> (
                        {booking.contact?.phone})
                      </span>
                      {booking.status === 'Pending' && (
                        <>
                          <Button size="sm" onClick={() => handleConfirm(booking._id)}>
                            Confirm
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => setRejectTarget(booking)}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                      {booking.status === 'Confirmed' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleComplete(booking._id)}
                        >
                          Mark Completed
                        </Button>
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

      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject Booking ${rejectTarget?.bookingRef || ''}`}
      >
        <form onSubmit={handleReject} className="space-y-4">
          <Input
            label="Rejection Reason (required)"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Operational unavailability for selected dates"
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={submitting}>
              Reject & Refund
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default BookingRequests;
