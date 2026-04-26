import React from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export default function StatCard({ label, value, sub, icon: Icon, trend, trendValue, color = 'accent' }) {
  const colorMap = {
    accent: 'text-accent bg-accent/10',
    success: 'text-success bg-success/10',
    warning: 'text-warning bg-warning/10',
    danger: 'text-danger bg-danger/10',
    info: 'text-info bg-info/10',
  };

  const iconClass = colorMap[color] || colorMap.accent;

  return (
    <motion.div
      whileHover={{ y: -2 }}
      className="bg-surface border border-border rounded-xl p-5 flex flex-col gap-3"
    >
      <div className="flex items-start justify-between">
        <p className="text-sm text-text-muted font-medium">{label}</p>
        {Icon && (
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${iconClass}`}>
            <Icon size={15} />
          </div>
        )}
      </div>
      <div>
        <p className="text-2xl font-display font-bold text-text-primary">{value}</p>
        {sub && <p className="text-xs text-text-muted mt-0.5">{sub}</p>}
      </div>
      {trend !== undefined && (
        <div className="flex items-center gap-1">
          {trend > 0 ? (
            <TrendingUp size={13} className="text-success" />
          ) : trend < 0 ? (
            <TrendingDown size={13} className="text-danger" />
          ) : (
            <Minus size={13} className="text-text-muted" />
          )}
          <span
            className={`text-xs font-medium ${
              trend > 0 ? 'text-success' : trend < 0 ? 'text-danger' : 'text-text-muted'
            }`}
          >
            {trendValue || `${Math.abs(trend)}%`}
          </span>
        </div>
      )}
    </motion.div>
  );
}
