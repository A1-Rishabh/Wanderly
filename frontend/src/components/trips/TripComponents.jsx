import { formatCurrency, formatDate } from '../../utils/format.js';
import { MapPinIcon } from '../ui/Icons.jsx';
import Button from '../ui/Button.jsx';

const TRIP_BADGES = {
  draft: 'bg-slate-100 text-muted',
  planned: 'bg-amber-50 text-status-pending',
  booked: 'bg-emerald-50 text-status-confirmed',
  completed: 'bg-blue-50 text-status-completed',
};

const CATEGORY_COLORS = {
  sightseeing: 'bg-teal-100 text-primary',
  food: 'bg-amber-100 text-accent-hover',
  stay: 'bg-blue-100 text-status-completed',
  transport: 'bg-purple-100 text-purple-700',
  activity: 'bg-emerald-100 text-status-confirmed',
  other: 'bg-slate-100 text-muted',
};

export const TripCard = ({ trip, isSelected, onSelect, onDelete }) => (
  <div
    className={`card cursor-pointer p-4 transition-all ${isSelected ? 'ring-2 ring-primary' : 'hover:border-primary/50'}`}
    onClick={() => onSelect(trip)}
  >
    <div className="flex items-start justify-between gap-2">
      <div>
        <h3 className="font-heading text-base font-bold text-ink">{trip.title}</h3>
        <p className="text-xs text-muted">
          {trip.destinationId?.name}, {trip.destinationId?.state}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {trip.packageId?.type && (
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase text-primary">
            {trip.packageId.type}
          </span>
        )}
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${TRIP_BADGES[trip.status] || TRIP_BADGES.draft}`}>
          {trip.status}
        </span>
      </div>
    </div>

    <p className="mt-2 text-xs text-muted">
      {formatDate(trip.startDate)} → {formatDate(trip.endDate)} • {trip.travellers?.adults || 1} adult(s)
      {trip.travellers?.children > 0 ? `, ${trip.travellers.children} child(ren)` : ''}
    </p>

    {trip.packageId?.title && (
      <p className="mt-1 truncate text-xs font-semibold text-ink">
        Package: {trip.packageId.title} ({trip.packageId.durationDays}D/{trip.packageId.durationNights}N)
      </p>
    )}

    {trip.bookingId?.bookingRef && (
      <p className="mt-1 text-xs font-medium text-primary">
        Linked Booking: {trip.bookingId.bookingRef} ({trip.bookingId.status})
      </p>
    )}

    <div className="mt-3 flex justify-end">
      <Button
        size="sm"
        variant="ghost"
        onClick={(e) => {
          e.stopPropagation();
          onDelete(trip._id);
        }}
      >
        Delete
      </Button>
    </div>
  </div>
);

export const ItineraryDayList = ({ days = [], onEditItem, onDeleteItem }) => {
  if (days.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-subtle-border p-8 text-center text-sm text-muted">
        No activities added yet. Add your Day 1 activity below!
      </p>
    );
  }

  return (
    <div className="space-y-5">
      {days.map(({ dayNumber, items }) => (
        <div key={dayNumber} className="rounded-2xl border border-subtle-border p-4">
          <div className="flex items-center justify-between">
            <h4 className="font-heading text-sm font-extrabold uppercase tracking-wider text-primary">
              Day {dayNumber}
            </h4>
            <span className="text-xs text-muted">
              {items.length} activit{items.length === 1 ? 'y' : 'ies'}
            </span>
          </div>

          <div className="mt-3 space-y-3 border-l-2 border-primary/20 pl-4">
            {items.map((item) => (
              <div key={item._id} className="relative flex flex-wrap items-start justify-between gap-3 rounded-xl bg-canvas p-3.5">
                <span className="absolute -left-[23px] top-4 h-2.5 w-2.5 rounded-full border-2 border-surface bg-primary" />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-surface px-2 py-0.5 text-xs font-bold text-muted shadow-sm">
                      #{item.order}
                    </span>
                    {item.time && <span className="text-xs font-bold text-primary">{item.time}</span>}
                    <span className="font-semibold text-ink">{item.title}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${CATEGORY_COLORS[item.category] || CATEGORY_COLORS.other}`}>
                      {item.category}
                    </span>
                  </div>
                  {item.location && (
                    <p className="flex items-center gap-1 text-xs text-muted">
                      <MapPinIcon className="h-3.5 w-3.5 text-primary" />
                      {item.location}
                    </p>
                  )}
                  {item.notes && <p className="text-xs text-muted">{item.notes}</p>}
                  {item.estimatedCost > 0 && (
                    <p className="text-xs font-bold text-ink">Est. {formatCurrency(item.estimatedCost)}</p>
                  )}
                </div>

                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => onEditItem(item)}>Edit</Button>
                  <Button size="sm" variant="ghost" onClick={() => onDeleteItem(item._id)}>Remove</Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
