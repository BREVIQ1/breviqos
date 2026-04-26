import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

export default function DonutChart({ data = [], centerLabel, centerValue, size = 200 }) {
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={size * 0.32}
            outerRadius={size * 0.45}
            dataKey="value"
            strokeWidth={0}
          >
            {data.map((entry, index) => (
              <Cell key={index} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{ background: '#13151C', border: '1px solid #252836', borderRadius: 8 }}
            labelStyle={{ color: '#F1F2F6' }}
          />
        </PieChart>
      </ResponsiveContainer>
      {(centerLabel || centerValue !== undefined) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          {centerValue !== undefined && (
            <span className="font-mono font-bold text-xl text-text-primary">{centerValue}</span>
          )}
          {centerLabel && (
            <span className="text-xs text-text-muted mt-0.5">{centerLabel}</span>
          )}
        </div>
      )}
    </div>
  );
}
