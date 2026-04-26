import React, { useState } from 'react';

function getPosition(date, startDate, totalDays) {
  const day = (new Date(date) - new Date(startDate)) / (1000 * 60 * 60 * 24);
  return Math.max(0, Math.min(100, (day / totalDays) * 100));
}

function getWidth(start, end, projectStart, totalDays) {
  const s = getPosition(start, projectStart, totalDays);
  const e = getPosition(end, projectStart, totalDays);
  return Math.max(1, e - s);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function ProjectTimeline({ epics = [], sprints = [], startDate, endDate }) {
  const [tooltip, setTooltip] = useState(null);

  if (!startDate || !endDate) {
    return (
      <div className="text-center py-12 text-text-muted text-sm">
        Set project start and end dates to view the timeline.
      </div>
    );
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  const totalDays = Math.max(1, (end - start) / (1000 * 60 * 60 * 24));

  // Build month markers
  const markers = [];
  const cur = new Date(start);
  cur.setDate(1);
  while (cur <= end) {
    const pos = getPosition(cur, start, totalDays);
    markers.push({ pos, label: `${MONTHS[cur.getMonth()]} ${cur.getFullYear()}` });
    cur.setMonth(cur.getMonth() + 1);
  }

  // Today marker
  const todayPos = getPosition(new Date(), start, totalDays);
  const showToday = todayPos >= 0 && todayPos <= 100;

  return (
    <div className="relative overflow-x-auto">
      {/* Month markers */}
      <div className="relative h-6 mb-1">
        {markers.map((m, i) => (
          <span
            key={i}
            className="absolute text-xs text-text-muted -translate-x-1/2"
            style={{ left: `${m.pos}%` }}
          >
            {m.label}
          </span>
        ))}
      </div>

      {/* Grid */}
      <div className="relative">
        {/* Month grid lines */}
        {markers.map((m, i) => (
          <div
            key={i}
            className="absolute top-0 bottom-0 border-l border-border opacity-40"
            style={{ left: `${m.pos}%` }}
          />
        ))}

        {/* Today line */}
        {showToday && (
          <div
            className="absolute top-0 bottom-0 border-l-2 border-accent z-10"
            style={{ left: `${todayPos}%` }}
          >
            <span className="absolute top-0 left-1 text-xs text-accent">Today</span>
          </div>
        )}

        {/* Sprint bars */}
        {sprints.map((sprint) => {
          if (!sprint.start_date || !sprint.end_date) return null;
          const left = getPosition(sprint.start_date, start, totalDays);
          const width = getWidth(sprint.start_date, sprint.end_date, start, totalDays);
          return (
            <div key={sprint.id} className="relative h-6 mb-1 flex items-center">
              <div
                className="absolute h-4 rounded-sm bg-surface-2 border border-border-2 flex items-center px-1.5"
                style={{ left: `${left}%`, width: `${width}%` }}
                title={sprint.name}
              >
                <span className="text-xs text-text-muted truncate">{sprint.name}</span>
              </div>
            </div>
          );
        })}

        {/* Epic bars */}
        {epics.map((epic) => {
          const epicStart = epic.start_date || startDate;
          const epicEnd = epic.end_date || endDate;
          const left = getPosition(epicStart, start, totalDays);
          const width = getWidth(epicStart, epicEnd, start, totalDays);
          return (
            <div key={epic.id} className="relative h-8 mb-2 flex items-center">
              <div
                className="absolute h-6 rounded flex items-center px-2 cursor-pointer transition-opacity hover:opacity-90"
                style={{
                  left: `${left}%`,
                  width: `${Math.max(width, 2)}%`,
                  background: epic.color || '#6366F1',
                  opacity: 0.85,
                }}
                onMouseEnter={(e) =>
                  setTooltip({ x: e.clientX, y: e.clientY, text: epic.title })
                }
                onMouseLeave={() => setTooltip(null)}
              >
                <span className="text-xs text-white font-medium truncate">{epic.title}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="fixed z-50 bg-surface border border-border rounded-lg px-3 py-1.5 text-xs text-text-primary pointer-events-none shadow-lg"
          style={{ top: tooltip.y - 40, left: tooltip.x + 10 }}
        >
          {tooltip.text}
        </div>
      )}
    </div>
  );
}
