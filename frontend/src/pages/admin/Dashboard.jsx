import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import { BookingStatusBadge } from '../../components/booking/BookingCard.jsx';
import Button from '../../components/ui/Button.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import {
  CompassIcon,
  TicketIcon,
  UsersIcon,
  WalletIcon,
} from '../../components/ui/Icons.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { useAuth } from '../../hooks/index.js';
import {
  getAdminStats,
  listAdminBookings,
  listAdminUsers,
  verifyProvider,
} from '../../services/api.js';
import { formatCurrency } from '../../utils/format.js';
import { formatDate } from '../../utils/format.js';

const BookingsChart = ({ monthly = [] }) => {
  const rows = [...monthly].reverse().slice(-6);
  if (rows.length === 0) {
    return <p className="py-10 text-center text-xs text-muted">No monthly booking data yet.</p>;
  }

  const maxCount = Math.max(...rows.map((r) => r.count), 1);
  const w = 380;
  const h = 150;
  const padX = 28;
  const padY = 22;

  const points = rows.map((row, idx) => {
    const x = rows.length === 1 ? w / 2 : padX + (idx * (w - padX * 2)) / (rows.length - 1);
    const y = h - padY - (row.count / maxCount) * (h - padY * 2);
    return { x, y, ...row };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');
  const area = `${padX},${h - padY} ${polyline} ${points[points.length - 1].x},${h - padY}`;

  return (
    <div className="mt-3">
      <svg viewBox={`0 0 ${w} ${h}`} className="h-44 w-full overflow-visible">
        <defs>
          <linearGradient id="adminChartFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((frac) => {
          const gy = h - padY - frac * (h - padY * 2);
          return (
            <line
              key={frac}
              x1={padX}
              x2={w - padX}
              y1={gy}
              y2={gy}
              stroke="currentColor"
              strokeDasharray="3 3"
              className="text-subtle-border"
            />
          );
        })}
        <polygon points={area} fill="url(#adminChartFill)" className="text-primary" />
        <polyline fill="none" stroke="currentColor" strokeWidth="2.5" points={polyline} className="text-primary" />
        {points.map((p) => (
          <g key={p.month}>
            <title>{`${p.month}: ${p.count} booking(s), ${formatCurrency(p.revenue)}`}</title>
            <circle cx={p.x} cy={p.y} r="4.5" className="fill-primary stroke-surface" strokeWidth="1.5" />
            <text x={p.x} y={p.y - 10} textAnchor="middle" className="fill-current text-[10px] font-bold text-ink">
              {p.count}
            </text>
            <text x={p.x} y={h - 3} textAnchor="middle" className="fill-current text-[10px] text-muted">
              {p.month.slice(2)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

const STATUS_META = [
  { key: 'Confirmed', color: 'bg-status-confirmed' },
  { key: 'Pending', color: 'bg-status-pending' },
  { key: 'Completed', color: 'bg-status-completed' },
  { key: 'Cancelled', color: 'bg-status-cancelled' },
  { key: 'Rejected', color: 'bg-red-400' },
];

const AdminDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [pendingList, setPendingList] = useState([]);
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);
  const { showToast } = useToast();

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getAdminStats(),
      listAdminUsers({ role: 'provider', verificationStatus: 'pending', limit: 5 }),
      listAdminBookings({ limit: 5 }),
    ])
      .then(([statsRes, usersRes, bookingsRes]) => {
        setStats(statsRes.data);
        setPendingList(usersRes.data.users || []);
        setRecentBookings(bookingsRes.data.bookings || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [reloadTick]);

  const handleVerify = async (id, status) => {
    try {
      await verifyProvider(id, status);
      showToast(`Provider ${status}`, 'success');
      setReloadTick((n) => n + 1);
    } catch (err) {
      showToast(err.message || 'Verification failed', 'error');
    }
  };

  const totalBk = stats?.totalBookings || 0;
  const maxTopRevenue = Math.max(...(stats?.topDestinations || []).map((d) => d.revenue), 1);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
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
                {(user?.name || 'A').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                Platform Operations
              </p>
              <h1 className="text-2xl font-extrabold text-ink">Admin Dashboard</h1>
              <p className="mt-0.5 text-sm text-muted">
                Live bookings, INR revenue, provider approvals, and catalog analytics.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/users">
              <Button>Manage Users</Button>
            </Link>
            <Link to="/admin/reports">
              <Button variant="outline">View Reports</Button>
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
                label="Total Bookings"
                value={totalBk}
                subtext={`${stats?.bookingsByStatus?.Confirmed || 0} confirmed`}
                tone="primary"
                Icon={TicketIcon}
              />
              <StatCard
                label="Total Revenue"
                value={stats?.testRevenue || 0}
                isCurrency
                subtext="Paid transactions"
                tone="confirmed"
                Icon={WalletIcon}
              />
              <StatCard
                label="Pending Providers"
                value={stats?.pendingProviders || 0}
                subtext={`${stats?.totalUsers || 0} total accounts`}
                tone="accent"
                Icon={UsersIcon}
              />
              <StatCard
                label="Active Catalog"
                value={stats?.totalPackages || 0}
                subtext={`${stats?.totalDestinations || 0} destinations • ${stats?.totalReviews || 0} reviews`}
                tone="completed"
                Icon={CompassIcon}
              />
            </div>

            {/* Pending Provider Quick Approvals */}
            {pendingList.length > 0 && (
              <div className="card border-l-4 border-accent p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-heading text-base font-bold text-ink">
                    Pending Provider Approvals ({pendingList.length})
                  </h2>
                  <Link to="/admin/users" className="text-xs font-bold text-primary hover:underline">
                    View all users →
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {pendingList.map((p) => (
                    <div
                      key={p._id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-subtle-border bg-canvas p-3.5 text-sm"
                    >
                      <div>
                        <p className="font-bold text-ink">
                          {p.providerProfile?.businessName || p.name}
                        </p>
                        <p className="text-xs text-muted">
                          {p.name} • {p.email}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => handleVerify(p._id, 'approved')}>
                          Approve
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleVerify(p._id, 'rejected')}>
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Analytics Row */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="card p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-heading text-base font-bold text-ink">Bookings Overview</h2>
                    <p className="text-xs text-muted">Monthly booking volume trend</p>
                  </div>
                  <Link to="/admin/reports" className="text-xs font-bold text-primary hover:underline">
                    Full report →
                  </Link>
                </div>
                <BookingsChart monthly={stats?.monthlyBookings || []} />
              </div>

              <div className="card space-y-4 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-heading text-base font-bold text-ink">
                      Booking Status Breakdown
                    </h2>
                    <p className="text-xs text-muted">Distribution across {totalBk} bookings</p>
                  </div>
                  <Link to="/admin/bookings" className="text-xs font-bold text-primary hover:underline">
                    Manage →
                  </Link>
                </div>
                <div className="space-y-3">
                  {STATUS_META.map(({ key, color }) => {
                    const count = stats?.bookingsByStatus?.[key] || 0;
                    const pct = totalBk > 0 ? Math.round((count / totalBk) * 100) : 0;
                    return (
                      <div key={key} className="space-y-1 text-xs">
                        <div className="flex justify-between font-medium">
                          <span className="text-ink">{key}</span>
                          <span className="font-bold text-muted">
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-canvas">
                          <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Operations Row */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="card space-y-3 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-base font-bold text-ink">Top Destinations</h2>
                  <Link to="/admin/destinations" className="text-xs font-bold text-primary hover:underline">
                    Catalog →
                  </Link>
                </div>
                <div className="space-y-3">
                  {(stats?.topDestinations || []).map((d, idx) => (
                    <div key={d._id} className="space-y-1.5 rounded-xl bg-canvas p-3 text-sm">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                            {idx + 1}
                          </span>
                          <span className="font-bold text-ink">{d.name}</span>
                          <span className="text-xs text-muted">{d.state}</span>
                        </div>
                        <span className="text-xs font-bold text-primary">
                          {d.bookings} bk • {formatCurrency(d.revenue)}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-surface">
                        <div
                          className="h-full rounded-full bg-accent"
                          style={{ width: `${Math.max(10, Math.round((d.revenue / maxTopRevenue) * 100))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card space-y-3 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-base font-bold text-ink">Recent Bookings Feed</h2>
                  <Link to="/admin/bookings" className="text-xs font-bold text-primary hover:underline">
                    View all →
                  </Link>
                </div>
                <div className="space-y-2.5">
                  {recentBookings.map((b) => (
                    <div
                      key={b._id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-subtle-border bg-canvas p-3 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-primary">{b.bookingRef}</span>
                          <BookingStatusBadge status={b.status} />
                        </div>
                        <p className="mt-1 font-semibold text-ink">{b.packageId?.title}</p>
                        <p className="text-muted">
                          {b.userId?.name} • {formatDate(b.startDate)}
                        </p>
                      </div>
                      <span className="font-heading text-sm font-extrabold text-ink">
                        {formatCurrency(b.price?.total)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
