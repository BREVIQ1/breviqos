import React from 'react';

export default function Card({ children, header, footer, className = '' }) {
  return (
    <div className={`bg-surface rounded-xl border border-border ${className}`}>
      {header && <div className="px-5 py-4 border-b border-border">{header}</div>}
      <div className="p-5">{children}</div>
      {footer && <div className="px-5 py-4 border-t border-border">{footer}</div>}
    </div>
  );
}
