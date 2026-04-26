import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Target, Clock, CheckSquare, TrendingUp } from 'lucide-react';
import { RadialBarChart, RadialBar, ResponsiveContainer } from 'recharts';
import { getTasks } from '../../api/tasks.api';
import { getGoals } from '../../api/goals.api';
import Badge from '../ui/Badge';
import ProgressBar from '../ui/ProgressBar';
import { SkeletonRect } from '../ui/Skeleton';
import useAuthStore from '../../store/authStore';

const PRIORITY_DOTS = {
  CRITICAL: 'bg-danger', HIGH: 'bg-warning', MEDIUM: 'bg-info', LOW: 'bg-success',
};

const TARGET_HOURS = 40;

export default function ConsultantDashboard() {
  const { user } = useAuthStore();

  const { data: tasksData, isLoading: tasksLoading } = useQuery({
    queryKey: ['my-tasks', user?.id],
    queryFn: () => getTasks({ assignee_id: user?.id }),
    enabled: !!user?.id,
  });

  const { data: goalsData, isLoading: goalsLoading } = useQuery({
    queryKey: ['my-goals', user?.id],
    queryFn: () => getGoals({ owner: user?.id }),
    enabled: !!user?.id,
  });

  const tasks = tasksData?.data || [];
  const goals = goalsData?.data || [];

  const todayTasks = tasks.filter((t) => {
    if (t.status === 'DONE') return false;
    if (!t.due_date) return t.status === 'IN_PROGRESS';
    const due = new Date(t.due_date);
    const today = new Date();
    return due <= new Date(today.setHours(23, 59, 59));
  });

  const hoursThisWeek = 0; // Would come from time logs API in a full impl
  const utilizationPct = Math.min(100, (hoursThisWeek / TARGET_HOURS) * 100);

  const radialData = [
    { name: 'Hours', value: utilizationPct, fill: '#6366F1' },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Hours Arc Chart */}
        <div className="bg-surface border border-border rounded-xl p-5 flex flex-col items-center">
          <h3 className="font-semibold text-text-primary mb-3 self-start">This Week</h3>
          <div className="relative">
            <ResponsiveContainer width={160} height={120}>
              <RadialBarChart
                cx="50%"
                cy="85%"
                innerRadius={50}
                outerRadius={70}
                startAngle={180}
                endAngle={0}
                data={radialData}
              >
                <RadialBar dataKey="value" cornerRadius={6} background={{ fill: '#1C1F2A' }} />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-end pb-1">
              <span className="font-mono font-bold text-xl text-text-primary">{hoursThisWeek}h</span>
              <span className="text-xs text-text-muted">of {TARGET_HOURS}h</span>
            </div>
          </div>
        </div>

        {/* Task summary */}
        <div className="bg-surface border border-border rounded-xl p-5">
          <h3 className="font-semibold text-text-primary mb-3">My Tasks</h3>
          {tasksLoading ? (
            <SkeletonRect className="h-20 rounded" />
          ) : (
            <div className="flex flex-col gap-2 text-sm">
              {['IN_PROGRESS', 'IN_REVIEW', 'TODO', 'BLOCKED'].map((status) => {
                const count = tasks.filter((t) => t.status === status).length;
                return count > 0 ? (
                  <div key={status} className="flex justify-between">
                    <span className="text-text-secondary">{status.replace('_', ' ')}</span>
                    <span className="font-mono text-text-primary">{count}</span>
                  </div>
                ) : null;
              })}
            </div>
          )}
        </div>

        {/* OKR summary */}
        <div className="bg-surface border border-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-text-primary">My Goals</h3>
            <Link to="/goals" className="text-xs text-accent hover:underline">View all</Link>
          </div>
          {goalsLoading ? (
            <SkeletonRect className="h-20 rounded" />
          ) : goals.slice(0, 2).map((g) => {
            const krs = g.key_results || [];
            const progress = krs.length
              ? krs.reduce((sum, kr) => sum + Math.min(100, (kr.current_value / kr.target_value) * 100), 0) / krs.length
              : 0;
            return (
              <div key={g.id} className="mb-3">
                <p className="text-xs text-text-secondary truncate mb-1">{g.title}</p>
                <ProgressBar value={progress} />
                <p className="text-xs text-text-muted mt-0.5">{progress.toFixed(0)}%</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Today's Tasks */}
      <div className="bg-surface border border-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-text-primary">Focus Today</h3>
          <Link to="/projects" className="text-xs text-accent hover:underline">View board</Link>
        </div>
        {tasksLoading ? (
          <div className="flex flex-col gap-2">
            {Array(3).fill(0).map((_, i) => <SkeletonRect key={i} className="h-10 rounded" />)}
          </div>
        ) : todayTasks.length === 0 ? (
          <p className="text-text-muted text-sm text-center py-4">No tasks due today — you're all clear!</p>
        ) : (
          <div className="flex flex-col gap-2">
            {todayTasks.slice(0, 6).map((task) => (
              <div key={task.id} className="flex items-center gap-3 px-3 py-2.5 bg-surface-2 rounded-lg text-sm">
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${PRIORITY_DOTS[task.priority] || 'bg-text-muted'}`} />
                <span className="flex-1 text-text-primary truncate">{task.title}</span>
                <Badge variant={task.status === 'IN_PROGRESS' ? 'info' : 'default'} size="sm">
                  {task.status.replace('_', ' ')}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
