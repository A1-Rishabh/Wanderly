const VARIANT_CLASSES = {
  primary: 'bg-primary hover:bg-primary-hover text-white shadow-sm hover:shadow',
  secondary:
    'bg-accent hover:bg-accent-hover text-slate-950 font-bold shadow-sm hover:shadow',
  outline:
    'border border-subtle-border bg-surface text-ink hover:bg-canvas dark:hover:bg-slate-800',
  danger: 'bg-status-cancelled hover:bg-red-700 text-white shadow-sm',
  ghost: 'text-muted hover:bg-black/5 hover:text-ink dark:hover:bg-white/10',
};

const SIZE_CLASSES = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-6 py-3 text-base',
};

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) => (
  <button
    type={type}
    disabled={disabled || loading}
    className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
    {...props}
  >
    {loading && (
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
    )}
    {children}
  </button>
);

export default Button;
