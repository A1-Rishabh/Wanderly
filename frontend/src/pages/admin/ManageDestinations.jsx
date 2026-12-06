import { useEffect, useRef, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import Button from '../../components/ui/Button.jsx';
import Input, { Select } from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import { StarIcon } from '../../components/ui/Icons.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { compressImageFile, formatCurrency } from '../../utils/format.js';
import {
  createDestination,
  deleteDestination,
  listDestinations,
  updateDestination,
} from '../../services/api.js';

const EMPTY_DEST = {
  name: '',
  state: '',
  region: 'North',
  shortDescription: '',
  description: '',
  coverImage: '',
  avgBudgetPerDay: 3500,
  bestTimeToVisit: 'October to March',
  categoriesText: 'Heritage, Nature',
  bestSeasonText: 'Winter, Autumn',
  isFeatured: false,
  status: 'active',
};

const REGIONS = ['North', 'South', 'East', 'West', 'Central', 'North-East', 'Islands'];
const toList = (csv) => csv.split(',').map((s) => s.trim()).filter(Boolean);

const ManageDestinations = () => {
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_DEST);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);
  const { showToast } = useToast();

  const reload = () => setReloadTick((n) => n + 1);

  useEffect(() => {
    setLoading(true);
    listDestinations({ limit: 50 })
      .then((res) => setDestinations(res.data.destinations || []))
      .catch((err) => showToast(err.message || 'Failed to load destinations', 'error'))
      .finally(() => setLoading(false));
  }, [reloadTick, showToast]);

  const openEdit = (d) => {
    setEditingId(d._id);
    setForm({
      name: d.name,
      state: d.state,
      region: d.region,
      shortDescription: d.shortDescription || '',
      description: d.description || '',
      coverImage: d.coverImage || '',
      avgBudgetPerDay: d.avgBudgetPerDay || 3000,
      bestTimeToVisit: d.bestTimeToVisit || '',
      categoriesText: (d.categories || []).join(', '),
      bestSeasonText: (d.bestSeason || []).join(', '),
      isFeatured: Boolean(d.isFeatured),
      status: d.status || 'active',
    });
    setShowModal(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setForm((prev) => ({ ...prev, coverImage: dataUrl }));
      showToast('Cover photo attached', 'success');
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
        name: form.name,
        state: form.state,
        region: form.region,
        shortDescription: form.shortDescription,
        description: form.description,
        coverImage: form.coverImage,
        avgBudgetPerDay: Number(form.avgBudgetPerDay),
        bestTimeToVisit: form.bestTimeToVisit,
        categories: toList(form.categoriesText),
        bestSeason: toList(form.bestSeasonText),
        isFeatured: form.isFeatured,
        status: form.status,
      };
      if (editingId) {
        await updateDestination(editingId, payload);
        showToast('Destination updated', 'success');
      } else {
        await createDestination(payload);
        showToast('Destination created', 'success');
      }
      setShowModal(false);
      reload();
    } catch (err) {
      showToast(err.message || 'Failed to save destination', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this destination permanently?')) return;
    try {
      await deleteDestination(id);
      showToast('Destination deleted', 'info');
      reload();
    } catch (err) {
      showToast(err.message || 'Cannot delete destination', 'error');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-ink">Manage Destinations</h1>
            <p className="text-sm text-muted">
              Create, update, feature, or remove destinations (blocked if linked packages exist).
            </p>
          </div>
          <Button
            onClick={() => {
              setEditingId(null);
              setForm(EMPTY_DEST);
              setShowModal(true);
            }}
          >
            + Add Destination
          </Button>
        </div>

        {loading ? (
          <Skeleton className="h-48 w-full" />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {destinations.map((d) => (
              <div key={d._id} className="card flex items-center justify-between gap-4 p-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={d.coverImage}
                    alt={d.name}
                    className="h-16 w-20 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading text-base font-bold text-ink">{d.name}</h3>
                      <span className="rounded-md bg-canvas px-2 py-0.5 text-[11px] font-medium text-muted">
                        {d.region}
                      </span>
                      {d.isFeatured && (
                        <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-slate-950">
                          Featured
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {d.state} • Avg Budget {formatCurrency(d.avgBudgetPerDay)}/day
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-ink">
                      <StarIcon className="h-3.5 w-3.5 text-amber-400" />
                      {d.avgRating || 'New'}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col gap-1.5 sm:flex-row">
                  <Button size="sm" variant="outline" onClick={() => openEdit(d)}>
                    Edit
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => handleDelete(d._id)}>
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
        title={editingId ? 'Edit Destination' : 'Add Destination'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <Input
              label="State"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              required
            />
            <Select
              label="Region"
              value={form.region}
              onChange={(e) => setForm({ ...form, region: e.target.value })}
            >
              {REGIONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </Select>
          </div>

          <Input
            label="Short Description"
            value={form.shortDescription}
            onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
          />
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-muted">
              Cover Photo
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-subtle-border bg-canvas p-3">
              {form.coverImage ? (
                <img
                  src={form.coverImage}
                  alt="Destination cover preview"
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
                  {form.coverImage ? 'Change Photo' : 'Upload Photo'}
                </Button>
                {form.coverImage && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setForm((prev) => ({ ...prev, coverImage: '' }))}
                  >
                    Remove
                  </Button>
                )}
              </div>
              <p className="w-full text-[11px] text-muted">PNG, JPG, or WebP up to 5 MB.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Avg Budget/Day (₹)"
              type="number"
              min={0}
              value={form.avgBudgetPerDay}
              onChange={(e) => setForm({ ...form, avgBudgetPerDay: e.target.value })}
            />
            <Input
              label="Best Time to Visit"
              value={form.bestTimeToVisit}
              onChange={(e) => setForm({ ...form, bestTimeToVisit: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Categories (comma-separated)"
              value={form.categoriesText}
              onChange={(e) => setForm({ ...form, categoriesText: e.target.value })}
            />
            <Input
              label="Best Season (comma-separated)"
              value={form.bestSeasonText}
              onChange={(e) => setForm({ ...form, bestSeasonText: e.target.value })}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
            />
            Featured on Home page
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Destination
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default ManageDestinations;
