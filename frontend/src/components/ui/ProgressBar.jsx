import React from 'react';
import { motion } from 'framer-motion';

export default function ProgressBar({ value = 0, max = 100, color = 'accent', height = 'h-1.5', showLabel = false }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const colorMap = {
    accent: 'bg-accent',
    success: 'bg-success',
    warning: 'bg-warning',
    danger: 'bg-danger',
    info: 'bg-info',
  };
  const barColor = colorMap[color] || colorMap.accent;

  return (
    <div className="w-full">
      {showLabel && (
        <div className="flex justify-between text-xs text-text-muted mb-1">
          <span>{Math.round(pct)}%</span>
          <span>{value} / {max}</span>
        </div>
      )}
      <div className={`w-full bg-surface-2 rounded-full overflow-hidden ${height}`}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className={`${height} ${barColor} rounded-full`}
        />
      </div>
    </div>
  );
}
