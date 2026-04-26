import React from 'react';

export default function Input({ label, error, helperText, prefix, suffix, className = '', ...props }) {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-sm font-medium text-text-secondary">{label}</label>
      )}
      <div className="relative flex items-center">
        {prefix && (
          <span className="absolute left-3 text-text-muted pointer-events-none">{prefix}</span>
        )}
        <input
          className={`w-full bg-surface-2 border ${
            error ? 'border-danger' : 'border-border-2'
          } rounded-lg px-3 py-2 text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors text-sm ${
            prefix ? 'pl-9' : ''
          } ${suffix ? 'pr-9' : ''} ${className}`}
          {...props}
        />
        {suffix && (
          <span className="absolute right-3 text-text-muted pointer-events-none">{suffix}</span>
        )}
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
      {helperText && !error && <p className="text-xs text-text-muted">{helperText}</p>}
    </div>
  );
}
