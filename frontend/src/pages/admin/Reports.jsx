import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import StatCard from '../../components/dashboard/StatCard.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import { getAdminStats } from '../../services/api.js';
import { formatCurrency } from '../../utils/format.js';

const Reports = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAdminStats()
      .then((res) => setStats(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const monthly = [...(stats?.monthlyBookings || [])].reverse();
  const maxRevenue = Math.max(...monthly.map((m) => m.revenue), 1);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Platform Reports</h1>
          <p className="text-sm text-muted">
            Monthly booking volume, INR revenue, and booking status distribution.
          </p>
        </div>

        {loading ? (
          <Skeleton className="h-56 w-full" />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard label="Total Bookings" value={stats?.totalBookings || 0} tone="primary" />
              <StatCard label="Total Revenue" value={stats?.testRevenue || 0} isCurrency tone="confirmed" />
              <StatCard label="Total Reviews" value={stats?.totalReviews || 0} tone="accent" />
            </div>

            {/* Revenue Bars & Status Breakdown */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="card space-y-4 p-5">
                <h2 className="font-heading text-base font-bold text-ink">Monthly Revenue</h2>
                {monthly.length === 0 ? (
                  <p className="text-sm text-muted">No revenue records yet.</p>
                ) : (
                  <div className="space-y-3">
                    {monthly.map((row) => (
                      <div key={row.month} className="space-y-1 text-xs">
                        <div className="flex justify-between font-medium">
                          <span className="text-ink">{row.month}</span>
                          <span className="font-bold text-primary">
                            {formatCurrency(row.revenue)} ({row.count})
                          </span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-canvas">
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-500"
                            style={{ width: `${Math.max(8, Math.round((row.revenue / maxRevenue) * 100))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card space-y-4 p-5">
                <h2 className="font-heading text-base font-bold text-ink">Bookings by Status</h2>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  {Object.entries(stats?.bookingsByStatus || {})
                    .filter(([k]) => k !== 'total')
                    .map(([k, count]) => (
                      <div key={k} className="flex items-center justify-between rounded-xl bg-canvas px-4 py-3">
                        <span className="font-medium text-muted">{k}</span>
                        <span className="font-heading text-lg font-extrabold text-ink">{count}</span>
                      </div>
                    ))}
                </div>
              </div>
            </div>

            <div className="card overflow-hidden p-5">
              <h2 className="mb-3 font-heading text-base font-bold text-ink">Monthly Breakdown Table</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-subtle-border text-xs uppercase text-muted">
                      <th className="py-2">Month</th>
                      <th className="py-2">Bookings</th>
                      <th className="py-2">Test Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-subtle-border">
                    {(stats?.monthlyBookings || []).map((row) => (
                      <tr key={row.month}>
                        <td className="py-2.5 font-semibold text-ink">{row.month}</td>
                        <td className="py-2.5 text-muted">{row.count}</td>
                        <td className="py-2.5 font-bold text-primary">{formatCurrency(row.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Reports;
