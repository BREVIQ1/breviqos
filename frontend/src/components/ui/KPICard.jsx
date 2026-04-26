import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

const colorMap = {
  accent: {
    bg: 'bg-accent/15',
    icon: 'text-accent',
    trend: 'text-accent',
  },
  success: {
    bg: 'bg-success/15',
    icon: 'text-success',
    trend: 'text-success',
  },
  warning: {
    bg: 'bg-warning/15',
    icon: 'text-warning',
    trend: 'text-warning',
  },
  danger: {
    bg: 'bg-danger/15',
    icon: 'text-danger',
    trend: 'text-danger',
  },
};

export default function KPICard({
  icon: Icon,
  value,
  label,
  trend,
  trendLabel,
  color = 'accent',
  className = '',
}) {
  const c = colorMap[color] || colorMap.accent;
  const hasTrend = trend !== undefined && trend !== null;
  const isPositive = hasTrend && trend >= 0;

  return (
    <div className={`bg-surface border border-border rounded-xl p-5 flex flex-col gap-3 ${className}`}>
      <div className="flex items-center justify-between">
        {Icon && (
          <div className={`w-10 h-10 rounded-lg ${c.bg} flex items-center justify-center`}>
            <Icon size={20} className={c.icon} />
          </div>
        )}
        {hasTrend && (
          <span
            className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
              isPositive
                ? 'bg-success/10 text-success'
                : 'bg-danger/10 text-danger'
            }`}
          >
            {isPositive ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
            {isPositive ? '+' : ''}
            {trend}%
          </span>
        )}
      </div>

      <div>
        <p className={`font-mono font-bold text-2xl text-text-primary`}>{value}</p>
        <p className="text-sm text-text-secondary mt-0.5">{label}</p>
        {trendLabel && (
          <p className="text-xs text-text-muted mt-1">{trendLabel}</p>
        )}
      </div>
    </div>
  );
}
