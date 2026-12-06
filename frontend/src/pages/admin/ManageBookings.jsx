import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import BookingCard from '../../components/booking/BookingCard.jsx';
import Button from '../../components/ui/Button.jsx';
import Input, { Select } from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { Pagination } from '../../components/ui/Feedback.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { useDebounce } from '../../hooks/index.js';
import { listAdminBookings, overrideBookingStatus } from '../../services/api.js';

const TRANSITIONS = {
  Pending: ['Confirmed', 'Rejected', 'Cancelled'],
  Confirmed: ['Cancelled', 'Completed'],
  Completed: [],
  Cancelled: [],
  Rejected: [],
};

const ALL_STATUSES = ['Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected'];

const ManageBookings = () => {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [bookings, setBookings] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  const [overrideTarget, setOverrideTarget] = useState(null);
  const [targetStatus, setTargetStatus] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const debouncedQ = useDebounce(q, 300);
  const { showToast } = useToast();
  const reload = () => setReloadTick((n) => n + 1);

  useEffect(() => {
    setLoading(true);
    listAdminBookings({
      page,
      limit: 12,
      ...(status ? { status } : {}),
      ...(debouncedQ ? { q: debouncedQ } : {}),
    })
      .then((res) => {
        setBookings(res.data.bookings || []);
        setMeta(res.meta || null);
      })
      .catch((err) => showToast(err.message || 'Failed to load bookings', 'error'))
      .finally(() => setLoading(false));
  }, [page, status, debouncedQ, reloadTick, showToast]);

  const handleOverride = async (e) => {
    e.preventDefault();
    if (!overrideTarget || !targetStatus) return;
    setSaving(true);
    try {
      await overrideBookingStatus(overrideTarget._id, { status: targetStatus, reason });
      showToast(`Booking updated to ${targetStatus}`, 'success');
      setOverrideTarget(null);
      setReason('');
      reload();
    } catch (err) {
      showToast(err.message || 'Status transition failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-ink dark:text-white">Manage All Bookings</h1>
          <p className="text-sm text-muted dark:text-slate-400">
            Filter platform bookings and execute allowed status transitions.
          </p>
        </div>

        <div className="card grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
          <Input
            placeholder="Search bookingRef or email..."
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
          />
          <Select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
          >
            <option value="">All Statuses</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </div>

        {loading ? (
          <Skeleton className="h-48 w-full" />
        ) : (
          <>
            <div className="space-y-4">
              {bookings.map((b) => {
                const options = TRANSITIONS[b.status] || [];
                return (
                  <BookingCard
                    key={b._id}
                    booking={b}
                    actions={
                      <>
                        <span className="mr-auto text-xs text-muted dark:text-slate-400">
                          {b.userId?.email} →{' '}
                          {b.providerId?.providerProfile?.businessName || b.providerId?.name}
                        </span>
                        {options.length > 0 && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setOverrideTarget(b);
                              setTargetStatus(options[0]);
                              setReason('');
                            }}
                          >
                            Update Status
                          </Button>
                        )}
                      </>
                    }
                  />
                );
              })}
            </div>
            <Pagination page={meta?.page || 1} totalPages={meta?.totalPages || 1} onPageChange={setPage} />
          </>
        )}
      </div>

      <Modal
        isOpen={Boolean(overrideTarget)}
        onClose={() => setOverrideTarget(null)}
        title={`Update Booking ${overrideTarget?.bookingRef || ''}`}
      >
        <form onSubmit={handleOverride} className="space-y-4">
          <Select
            label="Next Allowed Status"
            value={targetStatus}
            onChange={(e) => setTargetStatus(e.target.value)}
          >
            {(TRANSITIONS[overrideTarget?.status] || []).map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </Select>
          <Input
            label={targetStatus === 'Rejected' ? 'Reason (required for Rejected)' : 'Note (optional)'}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required={targetStatus === 'Rejected'}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOverrideTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Apply Status
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default ManageBookings;
