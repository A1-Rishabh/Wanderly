import { Link } from 'react-router-dom';
import { formatCurrency } from '../../utils/format.js';
import { CalendarIcon, MapPinIcon, StarIcon } from '../ui/Icons.jsx';
import Input, { Select } from '../ui/Input.jsx';
import Button from '../ui/Button.jsx';

const TYPE_STYLES = {
  tour: 'bg-[#164E63]/90 text-white',
  hotel: 'bg-accent text-slate-950',
  activity: 'bg-blue-600/90 text-white',
};

export const PackageFilters = ({ filters, destinations = [], onChange, onReset }) => (
  <div className="card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
    <Input placeholder="Search packages..." value={filters.q} onChange={(e) => onChange('q', e.target.value)} />
    <Select value={filters.destinationId} onChange={(e) => onChange('destinationId', e.target.value)}>
      <option value="">All Destinations</option>
      {destinations.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
    </Select>
    <Select value={filters.type} onChange={(e) => onChange('type', e.target.value)}>
      <option value="">All Types</option>
      <option value="tour">Tour</option>
      <option value="hotel">Hotel</option>
      <option value="activity">Activity</option>
    </Select>
    <Input type="number" placeholder="Max Price (₹)" value={filters.maxPrice} onChange={(e) => onChange('maxPrice', e.target.value)} />
    <Select value={filters.sort} onChange={(e) => onChange('sort', e.target.value)}>
      <option value="rating">Top Rated</option>
      <option value="price_asc">Price: Low to High</option>
      <option value="price_desc">Price: High to Low</option>
      <option value="duration_asc">Shortest Duration</option>
    </Select>
    <Button variant="outline" onClick={onReset}>Reset</Button>
  </div>
);

const PackageCard = ({ pkg }) => (
  <div className="card card-hover group flex flex-col overflow-hidden">
    <div className="relative h-48 overflow-hidden bg-slate-200 dark:bg-slate-800">
      <Link to={`/packages/${pkg._id}`}>
        <img
          src={pkg.images?.[0] || pkg.destinationId?.coverImage}
          alt={pkg.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
      </Link>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
      <span className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide backdrop-blur ${TYPE_STYLES[pkg.type] || TYPE_STYLES.tour}`}>
        {pkg.type}
      </span>
      <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white backdrop-blur">
        <CalendarIcon className="h-3.5 w-3.5" />
        {pkg.durationDays}D / {pkg.durationNights}N
      </span>
    </div>

    <div className="flex flex-1 flex-col justify-between space-y-3 p-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-muted">
          <span className="inline-flex min-w-0 items-center gap-1 font-medium">
            <MapPinIcon className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="truncate">
              {pkg.location ? `${pkg.location} • ` : ''}
              {pkg.destinationId?.name || 'India'}
              {pkg.destinationId?.state ? `, ${pkg.destinationId.state}` : ''}
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-ink">
            <StarIcon className="h-3.5 w-3.5 text-amber-400" />
            {pkg.avgRating || 'New'} ({pkg.reviewCount || 0})
          </span>
        </div>

        <Link to={`/packages/${pkg._id}`} className="block font-heading text-base font-bold leading-snug text-ink transition-colors hover:text-primary">
          {pkg.title}
        </Link>
        <p className="line-clamp-2 text-xs leading-relaxed text-muted">{pkg.description}</p>
        {pkg.type === 'activity' && pkg.activityTiming && (
          <p className="text-[11px] font-semibold text-primary">Timing: {pkg.activityTiming}</p>
        )}
        {pkg.type === 'tour' && pkg.travelTime && (
          <p className="text-[11px] font-semibold text-primary">Travel Time: {pkg.travelTime}</p>
        )}
        {pkg.type === 'hotel' && pkg.services?.length > 0 && (
          <p className="truncate text-[11px] font-semibold text-primary">
            Services: {pkg.services.slice(0, 3).join(' • ')}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-subtle-border pt-3">
        <div>
          <span className="font-heading text-lg font-extrabold text-ink">{formatCurrency(pkg.pricePerPerson)}</span>
          <span className="text-xs text-muted"> / person</span>
        </div>
        <Link to={`/packages/${pkg._id}`} className="rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-hover">
          View Details
        </Link>
      </div>
    </div>
  </div>
);

export default PackageCard;
