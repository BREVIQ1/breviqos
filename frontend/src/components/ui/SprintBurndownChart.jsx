import React from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from 'recharts';

export default function SprintBurndownChart({ data = [] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 4, right: 8, bottom: 4, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#252836" />
        <XAxis
          dataKey="date"
          tick={{ fill: '#6B7280', fontSize: 11 }}
          tickFormatter={(v) => {
            const d = new Date(v);
            return `${d.getMonth() + 1}/${d.getDate()}`;
          }}
        />
        <YAxis tick={{ fill: '#6B7280', fontSize: 11 }} />
        <Tooltip
          contentStyle={{ background: '#13151C', border: '1px solid #252836', borderRadius: 8 }}
          labelStyle={{ color: '#9CA3AF', fontSize: 12 }}
          labelFormatter={(v) => new Date(v).toLocaleDateString()}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: '#9CA3AF' }} />
        <Line
          type="monotone"
          dataKey="remaining"
          stroke="#6366F1"
          strokeWidth={2}
          dot={{ fill: '#6366F1', r: 3 }}
          name="Remaining"
          activeDot={{ r: 5 }}
        />
        <Line
          type="monotone"
          dataKey="ideal"
          stroke="#6B7280"
          strokeWidth={1.5}
          strokeDasharray="5 5"
          dot={false}
          name="Ideal"
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
