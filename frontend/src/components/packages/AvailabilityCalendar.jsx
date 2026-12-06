import { useEffect, useState } from 'react';
import { getPackageAvailability } from '../../services/api.js';
import Button from '../ui/Button.jsx';
import { Skeleton } from '../ui/Feedback.jsx';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const getInitialMonth = () => {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
};

const shiftMonth = (monthStr, delta) => {
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};

const formatMonthTitle = (monthStr) => {
  const [y, m] = monthStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

const AvailabilityCalendar = ({ packageId, selectedDate, onSelectDate }) => {
  const [month, setMonth] = useState(getInitialMonth);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getPackageAvailability(packageId, month)
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch(() => {
        if (active) setData(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [packageId, month]);

  const [y, m] = month.split('-').map(Number);
  const leadingBlanks = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();

  return (
    <div className="space-y-3 rounded-xl border border-subtle-border bg-slate-bg/60 p-3 dark:border-slate-800 dark:bg-slate-800/40">
      <div className="flex items-center justify-between">
        <Button size="sm" variant="outline" onClick={() => setMonth((val) => shiftMonth(val, -1))}>
          ←
        </Button>
        <span className="font-heading text-sm font-bold text-ink dark:text-white">
          {formatMonthTitle(month)}
        </span>
        <Button size="sm" variant="outline" onClick={() => setMonth((val) => shiftMonth(val, 1))}>
          →
        </Button>
      </div>

      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-muted dark:text-slate-400">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-1">{w}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {Array.from({ length: leadingBlanks }).map((_, idx) => (
              <div key={`blank-${idx}`} />
            ))}
            {(data?.days || []).map((day) => {
              const isSelected = selectedDate === day.date;
              const dayNum = Number(day.date.slice(8, 10));
              return (
                <button
                  key={day.date}
                  type="button"
                  disabled={!day.isAvailable}
                  onClick={() => onSelectDate(day.date, day.seatsLeft)}
                  title={day.isAvailable ? `${day.seatsLeft} seats left` : `Unavailable (${day.reason})`}
                  className={`rounded-lg border py-1.5 transition-all ${
                    isSelected
                      ? 'border-primary bg-primary text-white shadow-sm'
                      : day.isAvailable
                      ? 'border-subtle-border bg-white text-ink hover:border-primary hover:bg-primary/5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                      : 'cursor-not-allowed border-transparent bg-slate-200/60 text-slate-400 dark:bg-slate-800/50 dark:text-slate-600'
                  }`}
                >
                  <div className="font-semibold leading-none">{dayNum}</div>
                  <div className="mt-0.5 text-[9px] leading-none opacity-80">
                    {day.isAvailable ? `${day.seatsLeft}L` : '—'}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-4 pt-1 text-[11px] text-muted dark:text-slate-400">
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm border border-subtle-border bg-white dark:bg-slate-900" />
              Open
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-primary" />
              Selected
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-200 dark:bg-slate-700" />
              Closed
            </span>
          </div>
        </>
      )}
    </div>
  );
};

export default AvailabilityCalendar;
