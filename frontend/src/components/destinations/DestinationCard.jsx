import { Link } from 'react-router-dom';
import { formatCurrency } from '../../utils/format.js';
import { HeartIcon, MapPinIcon, StarIcon } from '../ui/Icons.jsx';
import Input, { Select } from '../ui/Input.jsx';
import Button from '../ui/Button.jsx';

const REGIONS = ['North', 'South', 'East', 'West', 'Central', 'North-East', 'Islands'];
const CATEGORIES = ['Heritage', 'Beach', 'Hill Station', 'Spiritual', 'Wildlife', 'Adventure', 'City', 'Nature'];
const SEASONS = ['Winter', 'Summer', 'Monsoon', 'Autumn', 'Spring'];

export const DestinationFilters = ({ filters, onChange, onReset }) => (
  <div className="card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
    <Input placeholder="Search city or state..." value={filters.q} onChange={(e) => onChange('q', e.target.value)} />
    <Select value={filters.region} onChange={(e) => onChange('region', e.target.value)}>
      <option value="">All Regions</option>
      {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
    </Select>
    <Select value={filters.category} onChange={(e) => onChange('category', e.target.value)}>
      <option value="">All Categories</option>
      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
    </Select>
    <Select value={filters.season} onChange={(e) => onChange('season', e.target.value)}>
      <option value="">All Seasons</option>
      {SEASONS.map((s) => <option key={s} value={s}>{s}</option>)}
    </Select>
    <Select value={filters.sort} onChange={(e) => onChange('sort', e.target.value)}>
      <option value="">Featured First</option>
      <option value="rating">Top Rated</option>
      <option value="budget_asc">Budget: Low to High</option>
      <option value="budget_desc">Budget: High to Low</option>
      <option value="name">Name (A-Z)</option>
    </Select>
    <Button variant="outline" onClick={onReset}>Reset Filters</Button>
  </div>
);

const DestinationCard = ({ destination, isSaved = false, onToggleSave }) => (
  <div className="card card-hover group overflow-hidden">
    <div className="relative h-52 overflow-hidden bg-slate-200 dark:bg-slate-800">
      <Link to={`/destinations/${destination.slug}`}>
        <img
          src={destination.coverImage}
          alt={destination.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
      </Link>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-black/15" />

      <div className="absolute left-3 top-3 flex gap-1.5">
        <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-slate-900 backdrop-blur">
          {destination.region}
        </span>
        {destination.isFeatured && (
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-slate-950 shadow-sm">
            Featured
          </span>
        )}
      </div>

      {onToggleSave && (
        <button
          type="button"
          onClick={() => onToggleSave(destination._id, isSaved)}
          aria-label={isSaved ? 'Remove from saved' : 'Save destination'}
          className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full shadow transition-transform active:scale-90 ${
            isSaved ? 'bg-primary text-white' : 'bg-white/90 text-slate-900 hover:bg-white'
          }`}
        >
          <HeartIcon filled={isSaved} className="h-4 w-4" />
        </button>
      )}

      <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white">
        <div>
          <Link to={`/destinations/${destination.slug}`} className="font-heading text-xl font-bold hover:underline">
            {destination.name}
          </Link>
          <p className="flex items-center gap-1 text-xs text-slate-200">
            <MapPinIcon className="h-3.5 w-3.5" />
            {destination.state}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-xs font-semibold backdrop-blur">
          <StarIcon className="h-3.5 w-3.5 text-amber-400" />
          {destination.avgRating || 'New'}
        </span>
      </div>
    </div>

    <div className="space-y-3 p-4">
      <p className="line-clamp-2 text-sm leading-relaxed text-muted">{destination.shortDescription}</p>
      <div className="flex flex-wrap gap-1.5">
        {(destination.categories || []).slice(0, 3).map((cat) => (
          <span key={cat} className="rounded-lg border border-subtle-border bg-canvas px-2.5 py-0.5 text-xs font-medium text-muted">
            {cat}
          </span>
        ))}
      </div>
      <div className="flex items-center justify-between border-t border-subtle-border pt-3 text-sm">
        <span className="text-xs text-muted">
          Avg Budget <strong className="text-ink">{formatCurrency(destination.avgBudgetPerDay)}</strong>/day
        </span>
        <Link to={`/destinations/${destination.slug}`} className="text-xs font-bold text-primary hover:underline">
          Explore →
        </Link>
      </div>
    </div>
  </div>
);

export default DestinationCard;
