import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import Button from '../../components/ui/Button.jsx';
import { Select } from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { Pagination } from '../../components/ui/Feedback.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { formatCurrency, formatDate } from '../../utils/format.js';
import { listAdminPackages } from '../../services/api.js';
import { deletePackage, updatePackageStatus } from '../../services/api.js';

const ManagePackages = () => {
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [packages, setPackages] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);
  const [detailTarget, setDetailTarget] = useState(null);
  const { showToast } = useToast();

  const reload = () => setReloadTick((n) => n + 1);

  useEffect(() => {
    setLoading(true);
    listAdminPackages({ page, limit: 12, ...(statusFilter ? { status: statusFilter } : {}) })
      .then((res) => {
        setPackages(res.data.packages || []);
        setMeta(res.meta || null);
      })
      .catch((err) => showToast(err.message || 'Failed to load packages', 'error'))
      .finally(() => setLoading(false));
  }, [page, statusFilter, reloadTick, showToast]);

  const handleToggleStatus = async (pkg) => {
    const next = pkg.status === 'published' ? 'unpublished' : 'published';
    try {
      await updatePackageStatus(pkg._id, next);
      showToast(`Package set to ${next}`, 'success');
      reload();
    } catch (err) {
      showToast(err.message || 'Status update failed', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this package permanently?')) return;
    try {
      await deletePackage(id);
      showToast('Package deleted', 'info');
      reload();
    } catch (err) {
      showToast(err.message || 'Cannot delete package', 'error');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-ink">Manage All Packages</h1>
            <p className="text-sm text-muted">
              Review all packages across draft, published, and unpublished states.
            </p>
          </div>
          <div className="w-44">
            <Select
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value);
              }}
            >
              <option value="">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="unpublished">Unpublished</option>
            </Select>
          </div>
        </div>

        {loading ? (
          <Skeleton className="h-48 w-full" />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {packages.map((pkg) => (
                <div key={pkg._id} className="card flex flex-col justify-between gap-3 p-4">
                  <div className="flex gap-3.5">
                    <img
                      src={pkg.images?.[0]}
                      alt={pkg.title}
                      className="h-20 w-24 shrink-0 rounded-xl object-cover bg-canvas"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-primary/10 px-2 py-0.5 text-[11px] font-bold uppercase text-primary">
                          {pkg.type}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold capitalize ${
                            pkg.status === 'published'
                              ? 'bg-emerald-100 text-status-confirmed'
                              : 'bg-amber-100 text-status-pending'
                          }`}
                        >
                          ● {pkg.status}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDetailTarget(pkg)}
                        className="mt-1 block w-full truncate text-left font-heading text-base font-bold text-ink transition-colors hover:text-primary"
                      >
                        {pkg.title}
                      </button>
                      <p className="text-xs text-muted">
                        {pkg.destinationId?.name}
                        {pkg.location ? ` (${pkg.location})` : ''} •{' '}
                        {pkg.providerId?.providerProfile?.businessName || pkg.providerId?.name} •{' '}
                        <strong className="text-ink">{formatCurrency(pkg.pricePerPerson)}</strong>
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap justify-end gap-2 border-t border-subtle-border pt-3">
                    <Button size="sm" variant="outline" onClick={() => setDetailTarget(pkg)}>
                      View Details
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => handleToggleStatus(pkg)}>
                      {pkg.status === 'published' ? 'Unpublish' : 'Publish'}
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => handleDelete(pkg._id)}>
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <Pagination page={meta?.page || 1} totalPages={meta?.totalPages || 1} onPageChange={setPage} />
          </>
        )}
      </div>

      <Modal
        isOpen={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={detailTarget?.title || 'Package Details'}
        maxWidth="max-w-2xl"
      >
        {detailTarget && (
          <div className="space-y-4 text-sm">
            {detailTarget.images?.[0] && (
              <img
                src={detailTarget.images[0]}
                alt={detailTarget.title}
                className="h-48 w-full rounded-xl object-cover border border-subtle-border"
              />
            )}

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded bg-primary/10 px-2.5 py-0.5 font-bold uppercase text-primary">
                {detailTarget.type}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-bold capitalize ${
                  detailTarget.status === 'published'
                    ? 'bg-emerald-100 text-status-confirmed'
                    : 'bg-amber-100 text-status-pending'
                }`}
              >
                ● {detailTarget.status}
              </span>
              <span className="text-muted">
                {detailTarget.destinationId?.name}
                {detailTarget.destinationId?.state ? `, ${detailTarget.destinationId.state}` : ''}
              </span>
              <span className="text-muted">•</span>
              <span className="font-medium text-ink">
                {detailTarget.providerId?.providerProfile?.businessName ||
                  detailTarget.providerId?.name}
              </span>
            </div>

            {detailTarget.description && (
              <p className="leading-relaxed text-muted">{detailTarget.description}</p>
            )}

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-subtle-border bg-canvas p-3.5 text-xs sm:grid-cols-4">
              <div>
                <p className="text-muted">Price / Person</p>
                <p className="font-heading text-sm font-bold text-primary">
                  {formatCurrency(detailTarget.pricePerPerson)}
                </p>
              </div>
              <div>
                <p className="text-muted">Duration</p>
                <p className="font-semibold text-ink">
                  {detailTarget.durationDays}D / {detailTarget.durationNights}N
                </p>
              </div>
              <div>
                <p className="text-muted">Capacity / Date</p>
                <p className="font-semibold text-ink">{detailTarget.capacityPerDate} seats</p>
              </div>
              <div>
                <p className="text-muted">
                  {detailTarget.type === 'activity'
                    ? 'Timing'
                    : detailTarget.type === 'tour'
                    ? 'Travel Time'
                    : 'Check-in / Out'}
                </p>
                <p className="font-semibold text-ink">
                  {detailTarget.type === 'activity'
                    ? detailTarget.activityTiming || '—'
                    : detailTarget.type === 'tour'
                    ? detailTarget.travelTime || '—'
                    : detailTarget.checkInOut || 'Standard'}
                </p>
              </div>
            </div>

            {detailTarget.location && (
              <p className="text-xs text-muted">
                Location: <strong className="text-ink">{detailTarget.location}</strong>
              </p>
            )}

            {detailTarget.type === 'hotel' && detailTarget.services?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {detailTarget.services.map((svc, idx) => (
                  <span
                    key={idx}
                    className="rounded-full border border-subtle-border bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-ink"
                  >
                    {svc}
                  </span>
                ))}
              </div>
            )}

            <p className="text-xs text-muted">
              Available:{' '}
              <strong className="text-ink">
                {formatDate(detailTarget.availableFrom)} – {formatDate(detailTarget.availableTo)}
              </strong>{' '}
              • Rating:{' '}
              <strong className="text-ink">
                ★ {detailTarget.avgRating || 'New'} ({detailTarget.reviewCount || 0})
              </strong>
            </p>

            {(detailTarget.inclusions?.length > 0 || detailTarget.exclusions?.length > 0) && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {detailTarget.inclusions?.length > 0 && (
                  <div className="rounded-xl border border-subtle-border bg-canvas p-3 text-xs">
                    <p className="mb-1.5 font-bold uppercase tracking-wider text-ink">Included</p>
                    <ul className="list-disc space-y-1 pl-4 text-muted">
                      {detailTarget.inclusions.map((inc, idx) => (
                        <li key={idx}>{inc}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {detailTarget.exclusions?.length > 0 && (
                  <div className="rounded-xl border border-subtle-border bg-canvas p-3 text-xs">
                    <p className="mb-1.5 font-bold uppercase tracking-wider text-ink">Not Included</p>
                    <ul className="list-disc space-y-1 pl-4 text-muted">
                      {detailTarget.exclusions.map((exc, idx) => (
                        <li key={idx}>{exc}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {detailTarget.itineraryOutline?.length > 0 && (
              <div className="space-y-2 rounded-xl border border-subtle-border bg-canvas p-3 text-xs">
                <p className="font-bold uppercase tracking-wider text-ink">Day-by-Day Outline</p>
                <div className="space-y-2">
                  {detailTarget.itineraryOutline.map((step) => (
                    <div key={step.day}>
                      <p className="font-semibold text-ink">
                        Day {step.day}: {step.title}
                      </p>
                      {step.description && <p className="text-muted">{step.description}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 border-t border-subtle-border pt-3">
              <Link to={`/packages/${detailTarget._id}`}>
                <Button size="sm" variant="outline">Open Full Page</Button>
              </Link>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  handleToggleStatus(detailTarget);
                  setDetailTarget(null);
                }}
              >
                {detailTarget.status === 'published' ? 'Unpublish' : 'Publish'}
              </Button>
              <Button size="sm" onClick={() => setDetailTarget(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
};

export default ManagePackages;
