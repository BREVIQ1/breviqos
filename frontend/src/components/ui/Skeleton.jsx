import React from 'react';

export default function Skeleton({ className = '', variant = 'rect' }) {
  if (variant === 'circle') return <SkeletonCircle className={className} />;
  if (variant === 'text') return <SkeletonText className={className} />;
  return <SkeletonRect className={className} />;
}

export function SkeletonText({ className = '', lines = 1 }) {
  if (lines === 1) {
    return (
      <div
        className={`h-4 bg-surface-2 rounded animate-pulse ${className}`}
      />
    );
  }
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="h-4 bg-surface-2 rounded animate-pulse"
          style={{ width: i === lines - 1 ? '70%' : '100%' }}
        />
      ))}
    </div>
  );
}

export function SkeletonRect({ className = '' }) {
  return (
    <div
      className={`bg-surface-2 rounded-lg animate-pulse ${className}`}
    />
  );
}

export function SkeletonCircle({ className = '' }) {
  return (
    <div
      className={`bg-surface-2 rounded-full animate-pulse ${className}`}
    />
  );
}
