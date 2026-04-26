import React from 'react';

const sizeMap = {
  sm: { outer: 'w-8 h-8', text: 'text-xs', dot: 'w-2 h-2 border' },
  md: { outer: 'w-10 h-10', text: 'text-sm', dot: 'w-2.5 h-2.5 border' },
  lg: { outer: 'w-14 h-14', text: 'text-base', dot: 'w-3 h-3 border-2' },
  xl: { outer: 'w-20 h-20', text: 'text-xl', dot: 'w-3.5 h-3.5 border-2' },
};

// Deterministic color from name string
function colorFromName(name = '') {
  const colors = [
    'bg-accent',
    'bg-info',
    'bg-success',
    'bg-warning',
    'bg-danger',
    'bg-purple-500',
    'bg-pink-500',
    'bg-teal-500',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Avatar({ src, name = '', size = 'md', online = false, className = '' }) {
  const sz = sizeMap[size] || sizeMap.md;
  const initials = getInitials(name);
  const bgColor = colorFromName(name);

  return (
    <div className={`relative inline-flex flex-shrink-0 ${className}`}>
      <div
        className={`${sz.outer} rounded-full overflow-hidden flex items-center justify-center select-none`}
      >
        {src ? (
          <img
            src={src}
            alt={name || 'avatar'}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              e.currentTarget.nextSibling && (e.currentTarget.nextSibling.style.display = 'flex');
            }}
          />
        ) : (
          <div
            className={`w-full h-full ${bgColor} flex items-center justify-center font-medium text-white ${sz.text}`}
          >
            {initials}
          </div>
        )}
      </div>
      {online && (
        <span
          className={`absolute bottom-0 right-0 ${sz.dot} rounded-full bg-success border-bg`}
        />
      )}
    </div>
  );
}
