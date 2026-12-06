import { createContext, useCallback, useContext, useState } from 'react';

const ToastContext = createContext(null);

const TYPE_STYLES = {
  success: 'border-status-confirmed bg-white text-ink dark:bg-slate-900 dark:text-emerald-100',
  error: 'border-status-cancelled bg-white text-ink dark:bg-slate-900 dark:text-red-100',
  info: 'border-primary bg-white text-ink dark:bg-slate-900 dark:text-teal-100',
};

const ICON_BADGES = {
  success: 'bg-emerald-100 text-status-confirmed',
  error: 'bg-red-100 text-status-cancelled',
  info: 'bg-teal-100 text-primary',
};

const ICONS = { success: '✓', error: '!', info: 'i' };

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => removeToast(id), 4000);
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2.5">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`flex items-center gap-3 rounded-xl border border-subtle-border border-l-4 px-4 py-3 text-sm font-medium shadow-xl dark:border-slate-800 ${TYPE_STYLES[toast.type] || TYPE_STYLES.info}`}
          >
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${ICON_BADGES[toast.type] || ICON_BADGES.info}`}
            >
              {ICONS[toast.type] || 'i'}
            </span>
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="text-xs text-muted hover:text-ink dark:hover:text-white"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};
