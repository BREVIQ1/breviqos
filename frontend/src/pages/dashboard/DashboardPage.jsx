import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  Target,
  Clock,
  DollarSign,
  CheckSquare,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import useAuthStore from '../../store/authStore';
import { getProjects } from '../../api/projects.api';
import { getTasks } from '../../api/tasks.api';
import { getGoals } from '../../api/goals.api';
import { getFinanceOverview } from '../../api/finance.api';
import { getUserTimeLogs } from '../../api/users.api';
import StatCard from '../../components/ui/StatCard';
import Badge from '../../components/ui/Badge';
import ProgressBar from '../../components/ui/ProgressBar';
import { PageLoader } from '../../components/ui/LoadingSpinner';

// Priority badge
function PriorityBadge({ priority }) {
  const map = {
    HIGH: 'danger',
    MEDIUM: 'warning',
    LOW: 'success',
    CRITICAL: 'danger',
  };
  return <Badge variant={map[priority] || 'default'}>{priority}</Badge>;
}

// Status badge
function StatusBadge({ status }) {
  const map = {
    TODO: 'default',
    IN_PROGRESS: 'info',
    IN_REVIEW: 'warning',
    DONE: 'success',
    BLOCKED: 'danger',
  };
  return <Badge variant={map[status] || 'default'}>{status?.replace('_', ' ')}</Badge>;
}

// Custom tooltip for recharts
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface border border-border rounded-lg px-3 py-2 shadow-xl">
      <p className="text-xs text-text-muted mb-1">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} className="text-xs font-medium" style={{ color: entry.color }}>
          {entry.name}: {entry.value}
        </p>
      ))}
    </div>
  );
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function buildWeeklyActivity(timeLogs, tasks) {
  const today = new Date();
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - i));
    return { date: d.toISOString().split('T')[0], day: DAY_LABELS[d.getDay()], hours: 0, tasks: 0 };
  });

  const doneByDate = {};
  (tasks || []).forEach((t) => {
    if (t.status === 'DONE' && t.updated_at) {
      const d = t.updated_at.split('T')[0];
      doneByDate[d] = (doneByDate[d] || 0) + 1;
    }
  });

  (timeLogs || []).forEach((log) => {
    const entry = days.find((d) => d.date === log.date);
    if (entry) entry.hours = Math.round((entry.hours + parseFloat(log.hours || 0)) * 10) / 10;
  });

  days.forEach((d) => {
    d.tasks = doneByDate[d.date] || 0;
  });

  return days;
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  const role = user?.role;

  const { data: projectsData, isLoading: projectsLoading, isError: projectsError } = useQuery({
    queryKey: ['projects', { limit: 5 }],
    queryFn: () => getProjects({ limit: 5, status: 'ACTIVE' }),
    select: (res) => res.data.data,
    staleTime: 60000,
    retry: 1,
  });

  const { data: tasksData, isLoading: tasksLoading, isError: tasksError } = useQuery({
    queryKey: ['tasks', { assignedToMe: true, limit: 5 }],
    queryFn: () => getTasks({ assignedToMe: true, limit: 5 }),
    select: (res) => res.data.data,
    staleTime: 60000,
    retry: 1,
  });

  const { data: goalsData } = useQuery({
    queryKey: ['goals', { limit: 4 }],
    queryFn: () => getGoals({ limit: 4 }),
    select: (res) => res.data.data,
    staleTime: 60000,
    retry: 1,
  });

  const { data: financeData } = useQuery({
    queryKey: ['finance-overview'],
    queryFn: getFinanceOverview,
    enabled: role === 'PARTNER' || role === 'FINANCE_ADMIN',
    select: (res) => res.data.data,
    staleTime: 60000,
    retry: 1,
  });

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 6);
  const { data: timeLogsData } = useQuery({
    queryKey: ['time-logs', user?.id, 'week'],
    queryFn: () => getUserTimeLogs(user.id, { date_from: weekStart.toISOString().split('T')[0], limit: 200 }),
    enabled: !!user?.id,
    select: (res) => res.data?.data?.timeLogs || [],
    staleTime: 60000,
  });

  // Don't block forever — if queries error out, show empty state
  const isLoading = (projectsLoading && !projectsError) || (tasksLoading && !tasksError);
  if (isLoading) return <PageLoader />;

  const projects = Array.isArray(projectsData?.projects) ? projectsData.projects : Array.isArray(projectsData) ? projectsData : [];
  const tasks = Array.isArray(tasksData?.tasks) ? tasksData.tasks : Array.isArray(tasksData) ? tasksData : [];
  const goals = Array.isArray(goalsData?.goals) ? goalsData.goals : Array.isArray(goalsData) ? goalsData : [];
  const activityData = buildWeeklyActivity(timeLogsData, tasks);
  const weeklyHours = (timeLogsData || []).reduce((s, l) => s + parseFloat(l.hours || 0), 0);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display font-bold text-2xl text-text-primary">
          {greeting()}, {user?.firstName || 'there'}.
        </h1>
        <p className="text-text-muted text-sm mt-0.5">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Active Projects"
          value={projects.length || 0}
          icon={FolderKanban}
          color="accent"
          sub="in progress"
        />
        <StatCard
          label="My Tasks"
          value={tasks.length || 0}
          icon={CheckSquare}
          color="info"
          sub="assigned to me"
        />
        <StatCard
          label="Goals"
          value={goals.length || 0}
          icon={Target}
          color="success"
          sub="active OKRs"
        />
        {(role === 'PARTNER' || role === 'FINANCE_ADMIN') && financeData ? (
          <StatCard
            label="Revenue Collected"
            value={`$${((parseFloat(financeData.summary?.collected) || 0) / 1000).toFixed(0)}k`}
            icon={DollarSign}
            color="warning"
          />
        ) : (
          <StatCard
            label="Hours This Week"
            value={`${weeklyHours.toFixed(1)}h`}
            icon={Clock}
            color="warning"
            sub="logged this week"
          />
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Activity chart */}
        <div className="lg:col-span-2 bg-surface border border-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold text-text-primary">Weekly Activity</h2>
            <div className="flex items-center gap-3 text-xs text-text-muted">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-accent" /> Tasks
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-success" /> Hours
              </span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={activityData}>
              <defs>
                <linearGradient id="tasksGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="hoursGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#252836" />
              <XAxis dataKey="day" tick={{ fill: '#6B7280', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#6B7280', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="tasks" stroke="#6366F1" fill="url(#tasksGrad)" strokeWidth={2} dot={false} name="Tasks" />
              <Area type="monotone" dataKey="hours" stroke="#10B981" fill="url(#hoursGrad)" strokeWidth={2} dot={false} name="Hours" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Goals progress */}
        <div className="bg-surface border border-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-text-primary">Goals</h2>
            <Link to="/goals" className="text-xs text-accent hover:text-accent-hover flex items-center gap-1">
              View all <ArrowRight size={11} />
            </Link>
          </div>
          {goals.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Target size={28} className="text-text-muted mb-2" />
              <p className="text-sm text-text-muted">No goals yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {goals.map((goal) => {
                const progress = goal.progress || 0;
                return (
                  <div key={goal.id} className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm text-text-primary font-medium leading-snug line-clamp-1">
                        {goal.title}
                      </p>
                      <span className="text-xs text-text-muted flex-shrink-0">{Math.round(progress)}%</span>
                    </div>
                    <ProgressBar value={progress} max={100} color={progress >= 70 ? 'success' : progress >= 40 ? 'warning' : 'danger'} />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* My Tasks */}
        <div className="bg-surface border border-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-text-primary">My Tasks</h2>
            <Link to="/projects" className="text-xs text-accent hover:text-accent-hover flex items-center gap-1">
              View all <ArrowRight size={11} />
            </Link>
          </div>
          {tasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <CheckSquare size={28} className="text-text-muted mb-2" />
              <p className="text-sm text-text-muted">No tasks assigned</p>
            </div>
          ) : (
            <div className="space-y-2">
              {tasks.slice(0, 6).map((task) => (
                <div
                  key={task.id}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-surface-2 transition-colors group"
                >
                  <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${task.priority === 'HIGH' || task.priority === 'CRITICAL'
                      ? 'bg-danger'
                      : task.priority === 'MEDIUM'
                        ? 'bg-warning'
                        : 'bg-success'
                    }`} />
                  <p className="flex-1 text-sm text-text-primary truncate">{task.title}</p>
                  <StatusBadge status={task.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active Projects */}
        <div className="bg-surface border border-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-text-primary">Active Projects</h2>
            <Link to="/projects" className="text-xs text-accent hover:text-accent-hover flex items-center gap-1">
              View all <ArrowRight size={11} />
            </Link>
          </div>
          {projects.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <FolderKanban size={28} className="text-text-muted mb-2" />
              <p className="text-sm text-text-muted">No active projects</p>
            </div>
          ) : (
            <div className="space-y-3">
              {projects.slice(0, 5).map((project) => {
                const progress = project.progress || project.completionPercentage || 0;
                return (
                  <Link
                    key={project.id}
                    to={`/projects/${project.id}`}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-surface-2 transition-colors group"
                  >
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: project.color || '#6366F1' + '20' }}>
                      <FolderKanban size={14} style={{ color: project.color || '#6366F1' }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-text-primary truncate">{project.name}</p>
                      <ProgressBar value={progress} max={100} height="h-1" />
                    </div>
                    <span className="text-xs text-text-muted flex-shrink-0">{Math.round(progress)}%</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
