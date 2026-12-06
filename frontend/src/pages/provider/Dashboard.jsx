import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import { BookingStatusBadge } from '../../components/booking/BookingCard.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import {
  BriefcaseIcon,
  CheckIcon,
  StarIcon,
  TicketIcon,
  WalletIcon,
} from '../../components/ui/Icons.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { useAuth } from '../../hooks/index.js';
import { formatCurrency } from '../../utils/format.js';
import { formatDate } from '../../utils/format.js';
import { getProviderStats } from '../../services/api.js';
import { listMyPackages } from '../../services/api.js';
import {
  confirmBooking,
  listProviderBookings,
  rejectBooking,
} from '../../services/api.js';

const STATUS_BADGE = {
  approved: 'bg-emerald-100 text-status-confirmed',
  pending: 'bg-amber-100 text-status-pending',
  rejected: 'bg-red-100 text-status-cancelled',
};

const ProviderDashboard = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [packages, setPackages] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const verificationStatus = user?.providerProfile?.verificationStatus || 'pending';
  const reload = () => setReloadTick((n) => n + 1);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getProviderStats(),
      listMyPackages({ limit: 4 }),
      listProviderBookings({ limit: 8 }),
    ])
      .then(([statsRes, pkgRes, bkRes]) => {
        setStats(statsRes.data);
        setPackages(pkgRes.data.packages || []);
        setBookings(bkRes.data.bookings || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [reloadTick]);

  const handleQuickConfirm = async (id) => {
    try {
      await confirmBooking(id);
      showToast('Booking confirmed!', 'success');
      reload();
    } catch (err) {
      showToast(err.message || 'Could not confirm', 'error');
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

  const bkSummary = stats?.bookings || {};
  const totalBk = bkSummary.total || 0;
  const pendingBookings = bookings.filter((b) => b.status === 'Pending');

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {verificationStatus !== 'approved' && (
          <div className="card border-l-4 border-status-pending bg-accent-light/50 p-4 text-sm text-ink">
            <strong>Verification Status: {verificationStatus.toUpperCase()}.</strong>{' '}
            {verificationStatus === 'pending'
              ? 'An administrator must approve your provider account before you can create or publish packages.'
              : 'Your provider application was rejected. Update your business profile and contact support.'}
          </div>
        )}

        {/* Business Header */}
        <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="flex items-center gap-4">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="h-14 w-14 rounded-2xl object-cover ring-2 ring-primary/20"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary font-heading text-xl font-extrabold text-white">
                {(user?.providerProfile?.businessName || user?.name || 'P').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold text-ink">
                  {user?.providerProfile?.businessName || user?.name}
                </h1>
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-bold capitalize ${
                    STATUS_BADGE[verificationStatus] || STATUS_BADGE.pending
                  }`}
                >
                  {verificationStatus}
                </span>
              </div>
              <p className="mt-0.5 text-sm text-muted">
                {user?.providerProfile?.description || 'Manage packages and traveller booking requests.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/provider/packages">
              <Button>+ Manage Packages</Button>
            </Link>
            <Link to="/provider/bookings">
              <Button variant="outline">All Requests</Button>
            </Link>
          </div>
        </div>

        {loading ? (
          <Skeleton className="h-48 w-full" />
        ) : (
          <>
            {/* 4 Pro KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Total Packages"
                value={stats?.packages?.total || 0}
                subtext={`${stats?.packages?.published || 0} published`}
                tone="primary"
                Icon={BriefcaseIcon}
              />
              <StatCard
                label="Pending Requests"
                value={bkSummary.Pending || 0}
                subtext={bkSummary.Pending > 0 ? 'Awaiting confirmation' : 'All caught up'}
                tone="accent"
                Icon={TicketIcon}
              />
              <StatCard
                label="Confirmed & Done"
                value={(bkSummary.Confirmed || 0) + (bkSummary.Completed || 0)}
                subtext={`${bkSummary.Completed || 0} completed`}
                tone="confirmed"
                Icon={CheckIcon}
              />
              <StatCard
                label="Total Earnings"
                value={stats?.testEarnings || 0}
                isCurrency
                subtext="Paid INR revenue"
                tone="completed"
                Icon={WalletIcon}
              />
            </div>

            {/* Booking Funnel Bar */}
            {totalBk > 0 && (
              <div className="card space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-muted">
                    Booking Pipeline ({totalBk} total)
                  </h2>
                  <div className="flex flex-wrap gap-3 text-xs text-muted">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-status-pending" />
                      Pending ({bkSummary.Pending || 0})
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-status-confirmed" />
                      Confirmed ({bkSummary.Confirmed || 0})
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-status-completed" />
                      Completed ({bkSummary.Completed || 0})
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-status-cancelled" />
                      Cancelled/Rejected ({(bkSummary.Cancelled || 0) + (bkSummary.Rejected || 0)})
                    </span>
                  </div>
                </div>
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-canvas">
                  <div
                    className="bg-status-pending"
                    style={{ width: `${((bkSummary.Pending || 0) / totalBk) * 100}%` }}
                  />
                  <div
                    className="bg-status-confirmed"
                    style={{ width: `${((bkSummary.Confirmed || 0) / totalBk) * 100}%` }}
                  />
                  <div
                    className="bg-status-completed"
                    style={{ width: `${((bkSummary.Completed || 0) / totalBk) * 100}%` }}
                  />
                  <div
                    className="bg-status-cancelled"
                    style={{
                      width: `${
                        (((bkSummary.Cancelled || 0) + (bkSummary.Rejected || 0)) / totalBk) * 100
                      }%`,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Action Queue: Pending Requests */}
              <div className="card space-y-4 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-base font-bold text-ink">
                    Action Queue ({pendingBookings.length} Pending)
                  </h2>
                  <Link to="/provider/bookings" className="text-xs font-bold text-primary hover:underline">
                    All bookings →
                  </Link>
                </div>
                {pendingBookings.length === 0 ? (
                  <p className="rounded-xl bg-canvas p-6 text-center text-sm text-muted">
                    No pending booking requests right now.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {pendingBookings.map((bk) => (
                      <div
                        key={bk._id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-subtle-border bg-canvas p-3.5"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-primary">
                              {bk.bookingRef}
                            </span>
                            <BookingStatusBadge status={bk.status} />
                          </div>
                          <p className="mt-1 text-sm font-bold text-ink">{bk.packageId?.title}</p>
                          <p className="text-xs text-muted">
                            {bk.userId?.name} • {bk.travellerCount} traveller(s) •{' '}
                            {formatDate(bk.startDate)} •{' '}
                            <strong className="text-ink">{formatCurrency(bk.price?.total)}</strong>
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => handleQuickConfirm(bk._id)}>
                            Confirm
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => setRejectTarget(bk)}>
                            Reject
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* My Packages Preview */}
              <div className="card space-y-4 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-base font-bold text-ink">My Packages</h2>
                  <Link to="/provider/packages" className="text-xs font-bold text-primary hover:underline">
                    Manage →
                  </Link>
                </div>
                {packages.length === 0 ? (
                  <p className="rounded-xl bg-canvas p-6 text-center text-sm text-muted">
                    No packages created yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {packages.map((pkg) => (
                      <div
                        key={pkg._id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-subtle-border bg-canvas p-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <img
                            src={pkg.images?.[0] || pkg.destinationId?.coverImage}
                            alt={pkg.title}
                            className="h-12 w-14 shrink-0 rounded-lg object-cover"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-heading text-sm font-bold text-ink">
                              {pkg.title}
                            </p>
                            <div className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                              <span className="font-bold text-ink">
                                {formatCurrency(pkg.pricePerPerson)}
                              </span>
                              <span>•</span>
                              <span
                                className={
                                  pkg.status === 'published'
                                    ? 'font-semibold text-status-confirmed'
                                    : 'font-semibold text-status-pending'
                                }
                              >
                                ● {pkg.status}
                              </span>
                            </div>
                          </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-ink">
                          <StarIcon className="h-3.5 w-3.5 text-amber-400" />
                          {pkg.avgRating || 'New'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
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

export default ProviderDashboard;
