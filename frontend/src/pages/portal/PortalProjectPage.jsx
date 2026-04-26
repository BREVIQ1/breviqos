import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CheckSquare, Clock, MessageSquare, FileText, Calendar } from 'lucide-react';
import { getProject, getProjectTimeline } from '../../api/projects.api';
import { getTasks } from '../../api/tasks.api';
import Badge from '../../components/ui/Badge';
import ProgressBar from '../../components/ui/ProgressBar';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';

const TASK_STATUS_VARIANTS = {
  TODO: 'default',
  IN_PROGRESS: 'info',
  IN_REVIEW: 'warning',
  DONE: 'success',
  BLOCKED: 'danger',
};

export default function PortalProjectPage() {
  const { projectId } = useParams();
  const [activeTab, setActiveTab] = useState('overview');

  const { data: project, isLoading: projectLoading } = useQuery({
    queryKey: ['portal-project', projectId],
    queryFn: () => getProject(projectId),
    select: (res) => res.data?.data?.project,
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['portal-tasks', projectId],
    queryFn: () => getTasks({ project_id: projectId }),
    select: (res) => {
      const d = res.data?.data;
      return (d?.tasks || []).filter((t) => !t.isInternal);
    },
  });

  const { data: timeline = [] } = useQuery({
    queryKey: ['portal-timeline', projectId],
    queryFn: () => getProjectTimeline(projectId),
    select: (res) => {
      const d = res.data?.data;
      return d?.events || [];
    },
  });

  if (projectLoading) return <PageLoader />;
  if (!project) return <div className="p-6 text-text-muted">Project not found.</div>;

  const progress = project.progress || project.completionPercentage || 0;
  const doneTasks = tasks.filter((t) => t.status === 'DONE').length;

  const tabs = [
    { id: 'overview', label: 'Overview', icon: FileText },
    { id: 'tasks', label: 'Tasks', icon: CheckSquare },
    { id: 'timeline', label: 'Timeline', icon: Clock },
  ];

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Link
        to="/portal"
        className="flex items-center gap-1.5 text-sm text-text-muted hover:text-text-primary transition-colors"
      >
        <ArrowLeft size={14} /> Back to Portal
      </Link>

      {/* Header */}
      <div className="bg-surface border border-border rounded-xl p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h1 className="font-display font-bold text-2xl text-text-primary">{project.name}</h1>
            {project.description && (
              <p className="text-text-muted text-sm mt-1">{project.description}</p>
            )}
          </div>
          <Badge variant={
            { ACTIVE: 'success', PLANNING: 'info', ON_HOLD: 'warning', COMPLETED: 'default' }[project.status] || 'default'
          }>
            {project.status?.replace('_', ' ')}
          </Badge>
        </div>
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-text-muted">
            <span>Overall Progress</span>
            <span className="font-medium text-text-primary">{Math.round(progress)}%</span>
          </div>
          <ProgressBar value={progress} max={100} height="h-3" color={progress >= 75 ? 'success' : 'accent'} />
        </div>
        <div className="flex items-center gap-6 mt-4 text-sm text-text-muted">
          <span className="flex items-center gap-1.5">
            <CheckSquare size={13} />
            {doneTasks} / {tasks.length} tasks done
          </span>
          {project.deadline && (
            <span className="flex items-center gap-1.5">
              <Calendar size={13} />
              Due {new Date(project.deadline).toLocaleDateString()}
            </span>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-border">
        <nav className="flex gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id ? 'border-accent text-accent' : 'border-transparent text-text-muted hover:text-text-primary'
                }`}
              >
                <Icon size={14} />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-surface border border-border rounded-xl p-4 text-center">
            <p className="text-2xl font-display font-bold text-text-primary">{tasks.length}</p>
            <p className="text-xs text-text-muted mt-1">Total Tasks</p>
          </div>
          <div className="bg-surface border border-border rounded-xl p-4 text-center">
            <p className="text-2xl font-display font-bold text-success">{doneTasks}</p>
            <p className="text-xs text-text-muted mt-1">Completed</p>
          </div>
          <div className="bg-surface border border-border rounded-xl p-4 text-center">
            <p className="text-2xl font-display font-bold text-info">{tasks.filter((t) => t.status === 'IN_PROGRESS').length}</p>
            <p className="text-xs text-text-muted mt-1">In Progress</p>
          </div>
          <div className="bg-surface border border-border rounded-xl p-4 text-center">
            <p className="text-2xl font-display font-bold text-text-muted">{tasks.filter((t) => t.status === 'TODO').length}</p>
            <p className="text-xs text-text-muted mt-1">Pending</p>
          </div>
        </div>
      )}

      {activeTab === 'tasks' && (
        <div className="space-y-3">
          {tasks.length === 0 ? (
            <EmptyState icon={CheckSquare} title="No tasks visible" description="Your team is working behind the scenes." />
          ) : (
            tasks.map((task) => (
              <div
                key={task.id}
                className="bg-surface border border-border rounded-xl p-4 flex items-start justify-between gap-4"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-text-primary">{task.title}</p>
                  {task.description && (
                    <p className="text-sm text-text-muted mt-1 line-clamp-2">{task.description}</p>
                  )}
                  {task.dueDate && (
                    <p className="text-xs text-text-muted mt-2 flex items-center gap-1">
                      <Calendar size={11} /> Due {new Date(task.dueDate).toLocaleDateString()}
                    </p>
                  )}
                </div>
                <Badge variant={TASK_STATUS_VARIANTS[task.status] || 'default'}>
                  {task.status?.replace('_', ' ')}
                </Badge>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'timeline' && (
        <div className="space-y-3">
          {timeline.length === 0 ? (
            <EmptyState icon={Clock} title="No timeline events" description="Project milestones will appear here." />
          ) : (
            <div className="relative pl-6">
              <div className="absolute left-2 top-0 bottom-0 w-0.5 bg-border" />
              {timeline.map((event, idx) => (
                <div key={event.id || idx} className="relative mb-4">
                  <div className="absolute -left-4 top-2 w-3 h-3 rounded-full bg-accent border-2 border-bg" />
                  <div className="bg-surface border border-border rounded-xl p-4 ml-2">
                    <p className="font-medium text-text-primary text-sm">{event.title || event.description}</p>
                    {event.date && (
                      <p className="text-xs text-text-muted mt-1">
                        {new Date(event.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
