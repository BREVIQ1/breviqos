import React from 'react';

export default function LoadingSpinner({ size = 'md', className = '' }) {
  const sizeMap = {
    sm: 'w-4 h-4 border-2',
    md: 'w-8 h-8 border-2',
    lg: 'w-12 h-12 border-4',
  };
  return (
    <div className={`${sizeMap[size] || sizeMap.md} border-border border-t-accent rounded-full animate-spin ${className}`} />
  );
}

export function PageLoader() {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[300px] gap-3">
      <LoadingSpinner size="lg" />
      <p className="text-sm text-text-muted">Loading...</p>
    </div>
  );
}
