import { useEffect, useRef, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import Button from '../../components/ui/Button.jsx';
import Input, { Select, Textarea } from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { EmptyState } from '../../components/ui/Feedback.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import { StarIcon } from '../../components/ui/Icons.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { useAuth } from '../../hooks/index.js';
import {
  compressImageFile,
  formatCurrency,
  getTodayInputDate,
  toInputDate,
} from '../../utils/format.js';
import { listDestinations } from '../../services/api.js';
import {
  createPackage,
  deletePackage,
  listMyPackages,
  updatePackage,
  updatePackageStatus,
} from '../../services/api.js';

const EMPTY_PKG = {
  destinationId: '',
  type: 'tour',
  title: '',
  location: '',
  description: '',
  activityTiming: '',
  servicesText: '',
  checkInOut: '',
  travelTime: '',
  itineraryOutline: [{ day: 1, title: '', description: '' }],
  durationDays: 3,
  durationNights: 2,
  pricePerPerson: 5000,
  capacityPerDate: 10,
  availableFrom: '2026-12-10',
  availableTo: '2027-12-31',
  difficulty: 'Easy',
  imageUrl: '',
  inclusionsText: 'Accommodation, Breakfast, Local Guide',
  exclusionsText: 'Flights, Personal Expenses',
  status: 'draft',
};

const STATUS_TABS = ['', 'published', 'draft', 'unpublished'];
const toList = (csv) => csv.split(',').map((s) => s.trim()).filter(Boolean);

const MyPackages = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isApproved = user?.providerProfile?.verificationStatus === 'approved';

  const [statusFilter, setStatusFilter] = useState('');
  const [packages, setPackages] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_PKG);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  const reload = () => setReloadTick((n) => n + 1);

  useEffect(() => {
    listDestinations({ limit: 100 })
      .then((destRes) => {
        const list = destRes.data.destinations || [];
        setDestinations(list);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    listMyPackages({ limit: 50, ...(statusFilter ? { status: statusFilter } : {}) })
      .then((pkgRes) => {
        setPackages(pkgRes.data.packages || []);
      })
      .catch((err) => showToast(err.message || 'Failed to load packages', 'error'))
      .finally(() => setLoading(false));
  }, [statusFilter, reloadTick, showToast]);

  const openCreate = () => {
    setEditingId(null);
    const todayDate = getTodayInputDate();
    setForm({
      ...EMPTY_PKG,
      destinationId: destinations[0]?._id || '',
      availableFrom: todayDate,
    });
    if (destinations.length === 0) {
      listDestinations({ limit: 100 })
        .then((destRes) => {
          const list = destRes.data.destinations || [];
          setDestinations(list);
          if (list[0]?._id) {
            setForm((prev) => ({ ...prev, destinationId: prev.destinationId || list[0]._id }));
          }
        })
        .catch(() => {});
    }
    setShowModal(true);
  };

  const openEdit = (pkg) => {
    setEditingId(pkg._id);
    const todayDate = getTodayInputDate();
    const rawFrom = toInputDate(pkg.availableFrom);
    const rawTo = toInputDate(pkg.availableTo);
    const safeFrom = rawFrom && rawFrom < todayDate ? todayDate : rawFrom;
    const safeTo = rawTo && rawTo < safeFrom ? safeFrom : rawTo;
    setForm({
      destinationId: pkg.destinationId?._id || pkg.destinationId || '',
      type: pkg.type,
      title: pkg.title,
      location: pkg.location || '',
      description: pkg.description || '',
      activityTiming: pkg.activityTiming || '',
      servicesText: (pkg.services || []).join(', '),
      checkInOut: pkg.checkInOut || '',
      travelTime: pkg.travelTime || '',
      itineraryOutline:
        pkg.itineraryOutline?.length > 0
          ? pkg.itineraryOutline.map((s) => ({
              day: s.day,
              title: s.title || '',
              description: s.description || '',
            }))
          : [{ day: 1, title: '', description: '' }],
      durationDays: pkg.durationDays,
      durationNights: pkg.durationNights,
      pricePerPerson: pkg.pricePerPerson,
      capacityPerDate: pkg.capacityPerDate,
      availableFrom: safeFrom,
      availableTo: safeTo,
      difficulty: pkg.difficulty || 'Easy',
      imageUrl: pkg.images?.[0] || '',
      inclusionsText: (pkg.inclusions || []).join(', '),
      exclusionsText: (pkg.exclusions || []).join(', '),
      status: pkg.status,
    });
    setShowModal(true);
  };

  const handleTypeChange = (nextType) => {
    setForm((prev) => {
      const updates = { ...prev, type: nextType };
      if (!editingId) {
        if (nextType === 'activity') {
          updates.durationDays = 1;
          updates.durationNights = 0;
        } else if (nextType === 'hotel') {
          updates.durationDays = 2;
          updates.durationNights = 1;
        } else {
          updates.durationDays = 3;
          updates.durationNights = 2;
        }
      }
      return updates;
    });
  };

  const updateItineraryRow = (idx, field, value) => {
    setForm((prev) => ({
      ...prev,
      itineraryOutline: prev.itineraryOutline.map((row, i) =>
        i === idx ? { ...row, [field]: value } : row
      ),
    }));
  };

  const addItineraryRow = () => {
    setForm((prev) => ({
      ...prev,
      itineraryOutline: [
        ...prev.itineraryOutline,
        { day: prev.itineraryOutline.length + 1, title: '', description: '' },
      ],
    }));
  };

  const removeItineraryRow = (idx) => {
    setForm((prev) => ({
      ...prev,
      itineraryOutline: prev.itineraryOutline.filter((_, i) => i !== idx),
    }));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setForm((prev) => ({ ...prev, imageUrl: dataUrl }));
      showToast('Photo attached', 'success');
    } catch (err) {
      showToast(err.message || 'Could not process image', 'error');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        destinationId: form.destinationId,
        type: form.type,
        title: form.title,
        location: form.location.trim(),
        description: form.description,
        durationDays: Number(form.durationDays),
        durationNights: Number(form.durationNights),
        pricePerPerson: Number(form.pricePerPerson),
        capacityPerDate: Number(form.capacityPerDate),
        availableFrom: form.availableFrom,
        availableTo: form.availableTo,
        difficulty: form.type === 'hotel' ? '' : form.difficulty,
        activityTiming: form.type === 'activity' ? form.activityTiming.trim() : '',
        services: form.type === 'hotel' ? toList(form.servicesText) : [],
        checkInOut: form.type === 'hotel' ? form.checkInOut.trim() : '',
        travelTime: form.type === 'tour' ? form.travelTime.trim() : '',
        itineraryOutline:
          form.type === 'tour'
            ? form.itineraryOutline
                .filter((row) => row.title.trim())
                .map((row, idx) => ({
                  day: Number(row.day) || idx + 1,
                  title: row.title.trim(),
                  description: row.description.trim(),
                }))
            : [],
        images: form.imageUrl ? [form.imageUrl.trim()] : [],
        inclusions: toList(form.inclusionsText),
        exclusions: toList(form.exclusionsText),
        status: form.status,
      };
      if (editingId) {
        await updatePackage(editingId, payload);
        showToast('Package updated', 'success');
      } else {
        await createPackage(payload);
        showToast('Package created', 'success');
      }
      setShowModal(false);
      reload();
    } catch (err) {
      showToast(err.message || 'Failed to save package', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusToggle = async (pkg) => {
    const next = pkg.status === 'published' ? 'unpublished' : 'published';
    try {
      await updatePackageStatus(pkg._id, next);
      showToast(`Package ${next}`, 'success');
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
            <h1 className="text-2xl font-extrabold text-ink">My Packages</h1>
            <p className="text-sm text-muted">
              Create, publish, and manage tour, hotel, and activity listings.
            </p>
          </div>
          <Button onClick={openCreate} disabled={!isApproved}>
            + Add Package
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab || 'all'}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold capitalize transition-all ${
                statusFilter === tab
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
        ) : packages.length === 0 ? (
          <EmptyState
            title="No packages found"
            description={
              isApproved
                ? 'Create your first package to start accepting bookings.'
                : 'Your account must be approved by an admin before creating packages.'
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {packages.map((pkg) => (
              <div key={pkg._id} className="card flex flex-col justify-between gap-4 p-4">
                <div className="flex gap-4">
                  <img
                    src={pkg.images?.[0] || pkg.destinationId?.coverImage}
                    alt={pkg.title}
                    className="h-24 w-28 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-bold uppercase text-primary">
                        {pkg.type}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                          pkg.status === 'published'
                            ? 'bg-emerald-100 text-status-confirmed'
                            : 'bg-amber-100 text-status-pending'
                        }`}
                      >
                        ● {pkg.status}
                      </span>
                      <span className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-ink">
                        <StarIcon className="h-3.5 w-3.5 text-amber-400" />
                        {pkg.avgRating || 'New'}
                      </span>
                    </div>
                    <h3 className="mt-1.5 truncate font-heading text-base font-bold text-ink">
                      {pkg.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-muted">
                      {pkg.destinationId?.name}
                      {pkg.location ? ` (${pkg.location})` : ''} • {pkg.durationDays}D/
                      {pkg.durationNights}N • Cap {pkg.capacityPerDate}/day
                    </p>
                    {pkg.type === 'activity' && pkg.activityTiming && (
                      <p className="mt-0.5 text-[11px] font-medium text-muted">
                        Timing: {pkg.activityTiming}
                      </p>
                    )}
                    {pkg.type === 'tour' && pkg.travelTime && (
                      <p className="mt-0.5 text-[11px] font-medium text-muted">
                        Travel time: {pkg.travelTime}
                      </p>
                    )}
                    {pkg.type === 'hotel' && pkg.services?.length > 0 && (
                      <p className="mt-0.5 truncate text-[11px] font-medium text-muted">
                        Services: {pkg.services.slice(0, 3).join(', ')}
                      </p>
                    )}
                    <p className="mt-1 font-heading text-sm font-extrabold text-primary">
                      {formatCurrency(pkg.pricePerPerson)} / person
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2 border-t border-subtle-border pt-3">
                  <Button size="sm" variant="outline" onClick={() => openEdit(pkg)}>
                    Edit
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => handleStatusToggle(pkg)}>
                    {pkg.status === 'published' ? 'Unpublish' : 'Publish'}
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => handleDelete(pkg._id)}>
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingId ? 'Edit Package' : 'Create Package'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Destination"
              value={form.destinationId}
              onChange={(e) => setForm({ ...form, destinationId: e.target.value })}
              required
            >
              <option value="" disabled>
                {destinations.length === 0 ? 'Loading destinations...' : 'Select a destination'}
              </option>
              {destinations.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name} ({d.state})
                </option>
              ))}
            </Select>
            <Select label="Type" value={form.type} onChange={(e) => handleTypeChange(e.target.value)}>
              <option value="tour">Tour</option>
              <option value="hotel">Hotel</option>
              <option value="activity">Activity</option>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Package Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
            <Input
              label={
                form.type === 'hotel'
                  ? 'Property Location / Address'
                  : form.type === 'activity'
                  ? 'Activity Location / Spot'
                  : 'Tour Location / Starting Point'
              }
              placeholder="e.g. Solang Valley, Manali"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              required
            />
          </div>

          <div className="space-y-3 rounded-2xl border border-subtle-border bg-canvas p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              {form.type === 'activity'
                ? 'Activity Timing & Details'
                : form.type === 'hotel'
                ? 'Hotel Services & Stay Details'
                : 'Tour Route, Travel Time & Itinerary'}
            </p>

            {form.type === 'activity' && (
              <>
                <Input
                  label="Activity Timing"
                  placeholder="e.g. 08:00 AM – 11:30 AM (Report 20 mins early)"
                  value={form.activityTiming}
                  onChange={(e) => setForm({ ...form, activityTiming: e.target.value })}
                  required
                />
                <Textarea
                  label="Activity Details"
                  placeholder="Describe the session flow, safety gear included, and what participants should bring..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  required
                />
              </>
            )}

            {form.type === 'hotel' && (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Services Provided (comma-separated)"
                    placeholder="Wi-Fi, Breakfast, Room Service, Laundry, Parking"
                    value={form.servicesText}
                    onChange={(e) => setForm({ ...form, servicesText: e.target.value })}
                    required
                  />
                  <Input
                    label="Check-in / Check-out Timing"
                    placeholder="Check-in 12:00 PM • Check-out 11:00 AM"
                    value={form.checkInOut}
                    onChange={(e) => setForm({ ...form, checkInOut: e.target.value })}
                  />
                </div>
                {toList(form.servicesText).length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {toList(form.servicesText).map((svc, idx) => (
                      <span
                        key={idx}
                        className="rounded-full border border-subtle-border bg-surface px-2.5 py-0.5 text-[11px] font-medium text-ink"
                      >
                        {svc}
                      </span>
                    ))}
                  </div>
                )}
                <Textarea
                  label="Hotel & Room Details"
                  placeholder="Describe room types, ambience, and nearby attractions..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </>
            )}

            {form.type === 'tour' && (
              <>
                <Input
                  label="Time to Reach Location"
                  placeholder="e.g. ~5 hrs drive from Delhi / 30 min from Jaipur Junction"
                  value={form.travelTime}
                  onChange={(e) => setForm({ ...form, travelTime: e.target.value })}
                  required
                />
                <Textarea
                  label="Tour Overview"
                  placeholder="Summarize what the tour covers, transport mode, and highlights..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-muted">
                      Day-by-Day Itinerary
                    </label>
                    <Button type="button" size="sm" variant="outline" onClick={addItineraryRow}>
                      + Add Day
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {form.itineraryOutline.map((row, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 gap-2 rounded-xl border border-subtle-border bg-surface p-3 sm:grid-cols-12"
                      >
                        <div className="sm:col-span-2">
                          <Input
                            label="Day"
                            type="number"
                            min={1}
                            value={row.day}
                            onChange={(e) => updateItineraryRow(idx, 'day', e.target.value)}
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <Input
                            label="Title"
                            placeholder="Day title"
                            value={row.title}
                            onChange={(e) => updateItineraryRow(idx, 'title', e.target.value)}
                          />
                        </div>
                        <div className="sm:col-span-5">
                          <Input
                            label="Details"
                            placeholder="Key stops & plan"
                            value={row.description}
                            onChange={(e) => updateItineraryRow(idx, 'description', e.target.value)}
                          />
                        </div>
                        <div className="flex items-end sm:col-span-1">
                          {form.itineraryOutline.length > 1 && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => removeItineraryRow(idx)}
                            >
                              ×
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Input
              label="Days"
              type="number"
              min={1}
              value={form.durationDays}
              onChange={(e) => setForm({ ...form, durationDays: e.target.value })}
              required
            />
            <Input
              label="Nights"
              type="number"
              min={0}
              value={form.durationNights}
              onChange={(e) => setForm({ ...form, durationNights: e.target.value })}
              required
            />
            <Input
              label="Price (₹)"
              type="number"
              min={1}
              value={form.pricePerPerson}
              onChange={(e) => setForm({ ...form, pricePerPerson: e.target.value })}
              required
            />
            <Input
              label="Capacity/Date"
              type="number"
              min={1}
              value={form.capacityPerDate}
              onChange={(e) => setForm({ ...form, capacityPerDate: e.target.value })}
              required
            />
          </div>

          <div className={`grid grid-cols-1 gap-3 ${form.type === 'hotel' ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
            <Input
              label="Available From"
              type="date"
              min={getTodayInputDate()}
              value={form.availableFrom}
              onChange={(e) => {
                const nextFrom = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  availableFrom: nextFrom,
                  availableTo: prev.availableTo && prev.availableTo < nextFrom ? nextFrom : prev.availableTo,
                }));
              }}
              required
            />
            <Input
              label="Available To"
              type="date"
              min={form.availableFrom || getTodayInputDate()}
              value={form.availableTo}
              onChange={(e) => setForm({ ...form, availableTo: e.target.value })}
              required
            />
            {form.type !== 'hotel' && (
              <Input
                label="Difficulty"
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
              />
            )}
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-muted">
              Package Photo
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-subtle-border bg-canvas p-3">
              {form.imageUrl ? (
                <img
                  src={form.imageUrl}
                  alt="Package preview"
                  className="h-16 w-24 shrink-0 rounded-lg object-cover border border-subtle-border"
                />
              ) : (
                <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-lg border border-dashed border-subtle-border bg-surface text-[11px] text-muted">
                  No photo
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {form.imageUrl ? 'Change Photo' : 'Upload Photo'}
                </Button>
                {form.imageUrl && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setForm((prev) => ({ ...prev, imageUrl: '' }))}
                  >
                    Remove
                  </Button>
                )}
              </div>
              <p className="w-full text-[11px] text-muted">
                PNG, JPG, or WebP up to 5 MB. Destination cover photo is used if left empty.
              </p>
            </div>
          </div>
          <Input
            label="Inclusions (comma-separated)"
            value={form.inclusionsText}
            onChange={(e) => setForm({ ...form, inclusionsText: e.target.value })}
          />
          <Input
            label="Exclusions (comma-separated)"
            value={form.exclusionsText}
            onChange={(e) => setForm({ ...form, exclusionsText: e.target.value })}
          />

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingId ? 'Save Changes' : 'Create Package'}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default MyPackages;
