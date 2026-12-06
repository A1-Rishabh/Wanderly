const FieldWrapper = ({ label, htmlFor, error, children }) => (
  <div className="space-y-1.5">
    {label && (
      <label htmlFor={htmlFor} className="block text-sm font-medium text-ink dark:text-slate-200">
        {label}
      </label>
    )}
    {children}
    {error && <p className="text-xs text-status-cancelled">{error}</p>}
  </div>
);

const Input = ({ label, error, id, className = '', ...props }) => {
  const inputId = id || props.name;
  const borderClass = error ? 'border-status-cancelled focus:border-status-cancelled' : '';
  return (
    <FieldWrapper label={label} htmlFor={inputId} error={error}>
      <input id={inputId} className={`input-field ${borderClass} ${className}`} {...props} />
    </FieldWrapper>
  );
};

export const Select = ({ label, error, id, className = '', children, ...props }) => {
  const selectId = id || props.name;
  return (
    <FieldWrapper label={label} htmlFor={selectId} error={error}>
      <select id={selectId} className={`input-field ${className}`} {...props}>
        {children}
      </select>
    </FieldWrapper>
  );
};

export const Textarea = ({ label, error, id, rows = 3, className = '', ...props }) => {
  const areaId = id || props.name;
  return (
    <FieldWrapper label={label} htmlFor={areaId} error={error}>
      <textarea id={areaId} rows={rows} className={`input-field ${className}`} {...props} />
    </FieldWrapper>
  );
};

export default Input;
