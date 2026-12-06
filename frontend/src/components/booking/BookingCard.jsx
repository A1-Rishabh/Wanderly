import { formatCurrency, formatDate } from '../../utils/format.js';
import { CalendarIcon, MapPinIcon } from '../ui/Icons.jsx';

const STATUS_STYLES = {
  Confirmed: 'bg-emerald-100 text-status-confirmed',
  Paid: 'bg-emerald-100 text-status-confirmed',
  Pending: 'bg-amber-100 text-status-pending',
  Cancelled: 'bg-red-100 text-status-cancelled',
  Rejected: 'bg-red-100 text-status-cancelled',
  Failed: 'bg-red-100 text-status-cancelled',
  Refunded: 'bg-blue-100 text-status-completed',
  Completed: 'bg-blue-100 text-status-completed',
};

export const BookingStatusBadge = ({ status }) => (
  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[status] || 'bg-slate-100 text-muted'}`}>
    {status}
  </span>
);

export const PriceBreakdown = ({ price, travellerCount }) => {
  if (!price) return null;
  return (
    <div className="space-y-2 rounded-xl bg-canvas p-4 text-sm border border-subtle-border">
      <div className="flex justify-between text-muted">
        <span>{formatCurrency(price.pricePerPerson)} × {travellerCount} traveller(s)</span>
        <span>{formatCurrency(price.subtotal)}</span>
      </div>
      <div className="flex justify-between text-muted">
        <span>GST ({Math.round((price.taxRate || 0.05) * 100)}%)</span>
        <span>{formatCurrency(price.taxAmount)}</span>
      </div>
      <div className="flex justify-between border-t border-subtle-border pt-2 font-heading text-base font-bold text-ink">
        <span>Total (INR)</span>
        <span className="text-primary">{formatCurrency(price.total)}</span>
      </div>
    </div>
  );
};

const BookingCard = ({ booking, actions }) => {
  const thumb = booking.packageId?.images?.[0] || booking.destinationId?.coverImage;

  return (
    <div className="card space-y-3 p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          {thumb && (
            <img src={thumb} alt={booking.packageId?.title || 'Package'} className="hidden h-16 w-20 shrink-0 rounded-xl object-cover sm:block" />
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-primary/10 px-2 py-0.5 font-mono text-xs font-bold text-primary">
                {booking.bookingRef}
              </span>
              {booking.packageId?.type && (
                <span className="rounded-full bg-slate-bg px-2.5 py-0.5 text-[11px] font-bold uppercase text-ink dark:bg-slate-800 dark:text-slate-200">
                  {booking.packageId.type}
                </span>
              )}
              <BookingStatusBadge status={booking.status} />
              <BookingStatusBadge status={booking.payment?.status} />
            </div>
            <h3 className="mt-1.5 font-heading text-base font-bold text-ink sm:text-lg">
              {booking.packageId?.title || 'Package'}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted">
              <span className="inline-flex items-center gap-1">
                <MapPinIcon className="h-3.5 w-3.5 text-primary" />
                {booking.destinationId?.name}, {booking.destinationId?.state}
              </span>
              <span className="inline-flex items-center gap-1">
                <CalendarIcon className="h-3.5 w-3.5" />
                {formatDate(booking.startDate)} → {formatDate(booking.endDate)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-baseline justify-between border-t border-subtle-border pt-2 sm:block sm:border-t-0 sm:pt-0 sm:text-right">
          <p className="font-heading text-lg font-extrabold text-ink">{formatCurrency(booking.price?.total)}</p>
          <p className="text-xs text-muted">
            {booking.travellerCount} traveller(s) • {booking.payment?.method?.toUpperCase()}
            {booking.payment?.detail ? ` (${booking.payment.detail})` : ''}
          </p>
        </div>
      </div>

      {(booking.rejectionReason || booking.cancellationReason) && (
        <p className="rounded-xl bg-red-50 px-3.5 py-2 text-xs text-status-cancelled dark:bg-red-950/40">
          <strong>Reason:</strong> {booking.rejectionReason || booking.cancellationReason}
        </p>
      )}

      {actions && (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-subtle-border pt-3">
          {actions}
        </div>
      )}
    </div>
  );
};

export default BookingCard;
