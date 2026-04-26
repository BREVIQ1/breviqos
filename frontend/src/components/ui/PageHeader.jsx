import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export default function PageHeader({ title, breadcrumbs = [], actions, className = '' }) {
  return (
    <div className={`flex items-start justify-between gap-4 ${className}`}>
      <div className="min-w-0">
        {breadcrumbs.length > 0 && (
          <nav className="flex items-center gap-1 mb-1" aria-label="Breadcrumb">
            {breadcrumbs.map((crumb, i) => (
              <React.Fragment key={i}>
                {i > 0 && <ChevronRight size={13} className="text-text-muted flex-shrink-0" />}
                {crumb.href ? (
                  <Link
                    to={crumb.href}
                    className="text-xs text-text-muted hover:text-text-secondary transition-colors truncate"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-xs text-text-muted truncate">{crumb.label}</span>
                )}
              </React.Fragment>
            ))}
          </nav>
        )}
        <h1 className="font-display font-bold text-2xl text-text-primary leading-tight truncate">
          {title}
        </h1>
      </div>

      {actions && (
        <div className="flex items-center gap-2 flex-shrink-0 mt-0.5">{actions}</div>
      )}
    </div>
  );
}
