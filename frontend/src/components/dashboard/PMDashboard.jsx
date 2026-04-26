import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Clock, AlertTriangle, Users, CheckSquare, ArrowRight } from 'lucide-react';
import { getProjects } from '../../api/projects.api';
import { getTasks } from '../../api/tasks.api';
import KPICard from '../ui/KPICard';
import Badge from '../ui/Badge';
import ProgressBar from '../ui/ProgressBar';
import { SkeletonRect } from '../ui/Skeleton';
import useAuthStore from '../../store/authStore';

export default function PMDashboard() {
  const { user } = useAuthStore();

  const { data: projectsData, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: () => getProjects(),
  });

  const { data: tasksData } = useQuery({
    queryKey: ['my-tasks'],
    queryFn: () => getTasks({ assignee_id: user?.id }),
    enabled: !!user?.id,
  });

  const projects = projectsData?.data?.data?.projects || projectsData?.data?.data || [];
  const tasks = tasksData?.data?.data?.tasks || tasksData?.data?.data || [];

  const upcoming = tasks.filter((t) => {
    if (!t.due_date || t.status === 'DONE') return false;
    const diff = (new Date(t.due_date) - new Date()) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= 7;
  });

  const overdue = tasks.filter((t) => {
    if (!t.due_date || t.status === 'DONE') return false;
    return new Date(t.due_date) < new Date();
  });

  const pendingApproval = tasks.filter((t) => t.status === 'IN_REVIEW');

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoading ? (
          Array(4).fill(0).map((_, i) => <SkeletonRect key={i} className="h-28 rounded-xl" />)
        ) : (
          <>
            <KPICard icon={CheckSquare} value={projects.filter((p) => p.status === 'ACTIVE').length} label="Active Projects" color="accent" />
            <KPICard icon={Clock} value={upcoming.length} label="Due This Week" color="warning" />
            <KPICard icon={AlertTriangle} value={overdue.length} label="Overdue Tasks" color="danger" />
            <KPICard icon={Users} value={pendingApproval.length} label="Awaiting Review" color="info" />
          </>
        )}
      </div>

      {/* My Projects */}
      <div className="bg-surface border border-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-text-primary">My Projects</h3>
          <Link to="/projects" className="text-sm text-accent hover:underline flex items-center gap-1">
            All <ArrowRight size={14} />
          </Link>
        </div>
        {isLoading ? (
          <div className="flex flex-col gap-2">
            {Array(3).fill(0).map((_, i) => <SkeletonRect key={i} className="h-16 rounded" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {projects.map((p) => {
              const budgetUsed = p.budget_total
                ? Math.min(100, ((p.budget_spent || 0) / p.budget_total) * 100)
                : 0;
              const daysLeft = p.deadline
                ? Math.max(0, Math.ceil((new Date(p.deadline) - new Date()) / (1000 * 60 * 60 * 24)))
                : null;
              return (
                <Link
                  key={p.id}
                  to={`/projects/${p.id}`}
                  className="block bg-surface-2 rounded-lg p-4 hover:border-border-2 border border-border transition-colors"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="text-sm font-medium text-text-primary line-clamp-2">{p.name}</h4>
                    <Badge variant={p.status === 'ACTIVE' ? 'success' : 'default'} size="sm">
                      {p.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-text-muted mb-3">{p.client?.name}</p>
                  <ProgressBar value={budgetUsed} />
                  <div className="flex justify-between text-xs text-text-muted mt-1.5">
                    <span>{budgetUsed.toFixed(0)}% budget</span>
                    {daysLeft !== null && (
                      <span className={daysLeft < 7 ? 'text-danger' : ''}>{daysLeft}d left</span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Upcoming Deadlines */}
      {upcoming.length > 0 && (
        <div className="bg-surface border border-border rounded-xl p-5">
          <h3 className="font-semibold text-text-primary mb-4">Due This Week</h3>
          <div className="flex flex-col gap-2">
            {upcoming.slice(0, 8).map((task) => (
              <div key={task.id} className="flex items-center justify-between px-3 py-2 rounded-lg bg-surface-2 text-sm">
                <span className="text-text-primary truncate">{task.title}</span>
                <span className="text-xs text-warning ml-3 flex-shrink-0">
                  {new Date(task.due_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
