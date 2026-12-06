import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import { TripCard } from '../../components/trips/TripComponents.jsx';
import { ItineraryDayList } from '../../components/trips/TripComponents.jsx';
import Button from '../../components/ui/Button.jsx';
import Input, { Select } from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { EmptyState } from '../../components/ui/Feedback.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { formatCurrency, getTodayInputDate } from '../../utils/format.js';
import { listDestinations } from '../../services/api.js';
import {
  addItineraryItem,
  createTrip,
  deleteItineraryItem,
  deleteTrip,
  getItinerary,
  listTrips,
  updateItineraryItem,
} from '../../services/api.js';

const EMPTY_TRIP = {
  destinationId: '',
  title: '',
  startDate: '',
  endDate: '',
  adults: 2,
  children: 0,
  notes: '',
};

const EMPTY_ITEM = {
  dayNumber: 1,
  order: 1,
  title: '',
  location: '',
  time: '',
  category: 'sightseeing',
  estimatedCost: '',
  notes: '',
};

const CATEGORIES = ['sightseeing', 'food', 'stay', 'transport', 'activity', 'other'];

const TripPlanner = () => {
  const [searchParams] = useSearchParams();
  const [trips, setTrips] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showTripModal, setShowTripModal] = useState(Boolean(searchParams.get('destinationId')));
  const [tripForm, setTripForm] = useState({
    ...EMPTY_TRIP,
    destinationId: searchParams.get('destinationId') || '',
  });
  const [itemForm, setItemForm] = useState(EMPTY_ITEM);
  const [editingItemId, setEditingItemId] = useState(null);
  const [saving, setSaving] = useState(false);

  const { showToast } = useToast();
  const targetTripId = searchParams.get('tripId');

  async function refreshItinerary(tripId) {
    if (!tripId) return setDays([]);
    try {
      const res = await getItinerary(tripId);
      setDays(res.data.days || []);
    } catch {
      setDays([]);
    }
  }

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [tripsRes, destRes] = await Promise.all([
          listTrips(),
          listDestinations({ limit: 50 }),
        ]);
        const tripList = tripsRes.data.trips || [];
        setTrips(tripList);
        setDestinations(destRes.data.destinations || []);
        const matched = targetTripId ? tripList.find((t) => t._id === targetTripId) : null;
        setSelectedTrip(matched || tripList[0] || null);
      } catch (err) {
        showToast(err.message || 'Failed to load trips', 'error');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [showToast, targetTripId]);

  useEffect(() => {
    refreshItinerary(selectedTrip?._id);
  }, [selectedTrip]);

  const totalEstimatedCost = days.reduce(
    (sum, day) =>
      sum + day.items.reduce((daySum, item) => daySum + (Number(item.estimatedCost) || 0), 0),
    0
  );

  const handleCreateTrip = async (e) => {
    e.preventDefault();
    const todayDate = getTodayInputDate();
    if (tripForm.startDate < todayDate || tripForm.endDate < todayDate) {
      return showToast('Please pick today or a future date.', 'error');
    }
    if (tripForm.endDate < tripForm.startDate) {
      return showToast('End date cannot be before start date.', 'error');
    }
    setSaving(true);
    try {
      const res = await createTrip({
        destinationId: tripForm.destinationId,
        title: tripForm.title,
        startDate: tripForm.startDate,
        endDate: tripForm.endDate,
        travellers: { adults: Number(tripForm.adults), children: Number(tripForm.children) },
        notes: tripForm.notes,
        status: 'planned',
      });
      const created = res.data.trip;
      setTrips((prev) => [created, ...prev]);
      setSelectedTrip(created);
      setShowTripModal(false);
      setTripForm(EMPTY_TRIP);
      showToast('Trip created!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to create trip', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTrip = async (tripId) => {
    if (!window.confirm('Delete this trip and all its itinerary activities?')) return;
    try {
      await deleteTrip(tripId);
      const remaining = trips.filter((t) => t._id !== tripId);
      setTrips(remaining);
      if (selectedTrip?._id === tripId) setSelectedTrip(remaining[0] || null);
      showToast('Trip deleted', 'info');
    } catch (err) {
      showToast(err.message || 'Failed to delete trip', 'error');
    }
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    if (!selectedTrip) return;
    setSaving(true);
    try {
      const payload = {
        ...itemForm,
        dayNumber: Number(itemForm.dayNumber),
        order: Number(itemForm.order),
        estimatedCost: itemForm.estimatedCost === '' ? undefined : Number(itemForm.estimatedCost),
      };
      if (editingItemId) {
        await updateItineraryItem(selectedTrip._id, editingItemId, payload);
        showToast('Activity updated', 'success');
      } else {
        await addItineraryItem(selectedTrip._id, payload);
        showToast('Activity added', 'success');
      }
      setEditingItemId(null);
      setItemForm(EMPTY_ITEM);
      await refreshItinerary(selectedTrip._id);
    } catch (err) {
      showToast(err.message || 'Failed to save activity', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteItem = async (itemId) => {
    if (!selectedTrip) return;
    if (!window.confirm('Remove this activity from your itinerary?')) return;
    try {
      await deleteItineraryItem(selectedTrip._id, itemId);
      await refreshItinerary(selectedTrip._id);
      showToast('Activity removed', 'info');
    } catch (err) {
      showToast(err.message || 'Failed to remove activity', 'error');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-ink dark:text-white">Trip Planner</h1>
            <p className="text-sm text-muted dark:text-slate-400">
              Create trips and organize day-by-day activities by Day Number & Order.
            </p>
          </div>
          <Button onClick={() => setShowTripModal(true)}>+ New Trip</Button>
        </div>

        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : trips.length === 0 ? (
          <EmptyState
            title="No trips planned yet"
            description="Create your first trip itinerary and add day-wise activities."
            action={<Button onClick={() => setShowTripModal(true)}>Create Trip</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="min-w-0 space-y-3">
              {trips.map((trip) => (
                <TripCard
                  key={trip._id}
                  trip={trip}
                  isSelected={selectedTrip?._id === trip._id}
                  onSelect={setSelectedTrip}
                  onDelete={handleDeleteTrip}
                />
              ))}
            </div>

            {selectedTrip && (
              <div className="min-w-0 space-y-6 lg:col-span-2">
                <div className="card space-y-4 p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold text-ink dark:text-white">
                        {selectedTrip.title}
                      </h2>
                      <p className="text-sm text-muted dark:text-slate-400">
                        {selectedTrip.destinationId?.name} •{' '}
                        {selectedTrip.notes || 'Day-by-day schedule'}
                      </p>
                    </div>
                    <div className="rounded-xl bg-primary/10 px-3 py-1.5 text-right">
                      <p className="text-[10px] font-bold uppercase text-primary">Est. Activities</p>
                      <p className="font-heading text-sm font-extrabold text-ink dark:text-white">
                        {formatCurrency(totalEstimatedCost)}
                      </p>
                    </div>
                  </div>

                  {selectedTrip.packageId && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-subtle-border bg-canvas p-3.5">
                      <div className="flex items-center gap-3 min-w-0">
                        {(selectedTrip.packageId.images?.[0] || selectedTrip.destinationId?.coverImage) && (
                          <img
                            src={
                              selectedTrip.packageId.images?.[0] ||
                              selectedTrip.destinationId?.coverImage
                            }
                            alt={selectedTrip.packageId.title}
                            className="h-12 w-16 shrink-0 rounded-xl object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                              {selectedTrip.packageId.type}
                            </span>
                            {selectedTrip.bookingId?.bookingRef && (
                              <span className="font-mono text-xs font-bold text-primary">
                                {selectedTrip.bookingId.bookingRef} ({selectedTrip.bookingId.status})
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-sm font-bold text-ink">
                            {selectedTrip.packageId.title}
                          </p>
                          <p className="text-xs text-muted">
                            {selectedTrip.packageId.durationDays}D / {selectedTrip.packageId.durationNights}N •{' '}
                            {formatCurrency(selectedTrip.packageId.pricePerPerson)} / person
                          </p>
                        </div>
                      </div>
                      <Link to={`/packages/${selectedTrip.packageId._id}`}>
                        <Button size="sm" variant="outline">View Package</Button>
                      </Link>
                    </div>
                  )}

                  <ItineraryDayList
                    days={days}
                    onEditItem={(item) => {
                      setEditingItemId(item._id);
                      setItemForm({
                        dayNumber: item.dayNumber,
                        order: item.order,
                        title: item.title,
                        location: item.location || '',
                        time: item.time || '',
                        category: item.category || 'other',
                        estimatedCost: item.estimatedCost ?? '',
                        notes: item.notes || '',
                      });
                    }}
                    onDeleteItem={handleDeleteItem}
                  />
                </div>

                <form onSubmit={handleSaveItem} className="card space-y-4 p-6">
                  <h3 className="text-base font-bold text-ink dark:text-white">
                    {editingItemId ? 'Edit Itinerary Activity' : 'Add Activity to Itinerary'}
                  </h3>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <Input
                      label="Day #"
                      type="number"
                      min={1}
                      value={itemForm.dayNumber}
                      onChange={(e) => setItemForm({ ...itemForm, dayNumber: e.target.value })}
                      required
                    />
                    <Input
                      label="Order"
                      type="number"
                      min={0}
                      value={itemForm.order}
                      onChange={(e) => setItemForm({ ...itemForm, order: e.target.value })}
                      required
                    />
                    <Input
                      label="Time (HH:mm)"
                      placeholder="09:30"
                      value={itemForm.time}
                      onChange={(e) => setItemForm({ ...itemForm, time: e.target.value })}
                    />
                    <Select
                      label="Category"
                      value={itemForm.category}
                      onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </Select>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <Input
                      label="Activity Title"
                      value={itemForm.title}
                      onChange={(e) => setItemForm({ ...itemForm, title: e.target.value })}
                      required
                    />
                    <Input
                      label="Location"
                      value={itemForm.location}
                      onChange={(e) => setItemForm({ ...itemForm, location: e.target.value })}
                    />
                    <Input
                      label="Est. Cost (₹)"
                      type="number"
                      min={0}
                      value={itemForm.estimatedCost}
                      onChange={(e) => setItemForm({ ...itemForm, estimatedCost: e.target.value })}
                    />
                  </div>

                  <Input
                    label="Notes"
                    value={itemForm.notes}
                    onChange={(e) => setItemForm({ ...itemForm, notes: e.target.value })}
                  />

                  <div className="flex justify-end gap-2">
                    {editingItemId && (
                      <Button
                        variant="outline"
                        onClick={() => {
                          setEditingItemId(null);
                          setItemForm(EMPTY_ITEM);
                        }}
                      >
                        Cancel Edit
                      </Button>
                    )}
                    <Button type="submit" loading={saving}>
                      {editingItemId ? 'Update Activity' : 'Add Activity'}
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}
      </div>

      <Modal isOpen={showTripModal} onClose={() => setShowTripModal(false)} title="Create New Trip">
        <form onSubmit={handleCreateTrip} className="space-y-4">
          <Select
            label="Destination"
            value={tripForm.destinationId}
            onChange={(e) => setTripForm({ ...tripForm, destinationId: e.target.value })}
            required
          >
            <option value="">Select a destination...</option>
            {destinations.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name} ({d.state})
              </option>
            ))}
          </Select>
          <Input
            label="Trip Title"
            placeholder="Winter Rajasthan Getaway"
            value={tripForm.title}
            onChange={(e) => setTripForm({ ...tripForm, title: e.target.value })}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Start Date"
              type="date"
              min={getTodayInputDate()}
              value={tripForm.startDate}
              onChange={(e) => {
                const nextStart = e.target.value;
                setTripForm((prev) => ({
                  ...prev,
                  startDate: nextStart,
                  endDate: prev.endDate && prev.endDate < nextStart ? nextStart : prev.endDate,
                }));
              }}
              required
            />
            <Input
              label="End Date"
              type="date"
              min={tripForm.startDate || getTodayInputDate()}
              value={tripForm.endDate}
              onChange={(e) => setTripForm({ ...tripForm, endDate: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Adults"
              type="number"
              min={1}
              value={tripForm.adults}
              onChange={(e) => setTripForm({ ...tripForm, adults: e.target.value })}
              required
            />
            <Input
              label="Children"
              type="number"
              min={0}
              value={tripForm.children}
              onChange={(e) => setTripForm({ ...tripForm, children: e.target.value })}
            />
          </div>
          <Input
            label="Notes"
            value={tripForm.notes}
            onChange={(e) => setTripForm({ ...tripForm, notes: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowTripModal(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Create Trip
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default TripPlanner;
