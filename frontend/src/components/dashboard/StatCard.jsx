import { useCountUp } from '../../hooks/index.js';
import { formatCurrency } from '../../utils/format.js';

const TONE_STYLES = {
  primary: { bar: 'bg-primary', iconBg: 'bg-primary/10 text-primary' },
  accent: { bar: 'bg-accent', iconBg: 'bg-accent/20 text-accent-hover dark:text-accent' },
  confirmed: { bar: 'bg-status-confirmed', iconBg: 'bg-emerald-100 text-status-confirmed dark:bg-emerald-950' },
  completed: { bar: 'bg-status-completed', iconBg: 'bg-blue-100 text-status-completed dark:bg-blue-950' },
};

const StatCard = ({ label, value, isCurrency = false, subtext, tone = 'primary', Icon }) => {
  const animated = useCountUp(value);
  const style = TONE_STYLES[tone] || TONE_STYLES.primary;

  return (
    <div className="card relative overflow-hidden p-5 transition-shadow hover:shadow-md">
      <div className={`absolute left-0 top-0 h-full w-1 ${style.bar}`} />
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-muted">{label}</p>
        {Icon && (
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${style.iconBg}`}>
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <p className="mt-2 font-heading text-2xl font-extrabold tabular-nums text-ink sm:text-3xl">
        {isCurrency ? formatCurrency(animated) : animated.toLocaleString('en-IN')}
      </p>
      {subtext && (
        <p className="mt-1.5 inline-flex items-center rounded-md bg-canvas px-2 py-0.5 text-[11px] font-semibold text-muted">
          {subtext}
        </p>
      )}
    </div>
  );
};

export default StatCard;
