import Button from './Button.jsx';

export const Skeleton = ({ className = 'h-6 w-full' }) => (
  <div className={`animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800 ${className}`} />
);

export const CardSkeleton = () => (
  <div className="card space-y-3 p-4">
    <Skeleton className="h-44 w-full" />
    <Skeleton className="h-5 w-3/4" />
    <Skeleton className="h-4 w-1/2" />
    <Skeleton className="h-8 w-1/3" />
  </div>
);

export const EmptyState = ({ title = 'Nothing here yet', description, action }) => (
  <div className="card flex flex-col items-center justify-center px-6 py-12 text-center">
    <p className="font-heading text-lg font-semibold text-ink">{title}</p>
    {description && <p className="mt-1 max-w-md text-sm text-muted">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorState = ({ message = 'Failed to load data.', onRetry }) => (
  <div className="card border-red-200 bg-red-50/70 p-6 text-center dark:border-red-900 dark:bg-red-950/30">
    <p className="text-sm font-medium text-status-cancelled">{message}</p>
    {onRetry && (
      <Button variant="outline" size="sm" onClick={onRetry} className="mt-3">
        Retry
      </Button>
    )}
  </div>
);

export const Pagination = ({ page = 1, totalPages = 1, onPageChange }) => {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-6 flex items-center justify-center gap-2">
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        Previous
      </Button>
      <span className="px-3 text-sm text-muted">
        Page {page} of {totalPages}
      </span>
      <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
        Next
      </Button>
    </div>
  );
};
