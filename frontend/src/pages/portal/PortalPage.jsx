import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { FolderKanban, Calendar, CheckSquare, TrendingUp, ArrowRight } from 'lucide-react';
import { getProjects } from '../../api/projects.api';
import useAuthStore from '../../store/authStore';
import Badge from '../../components/ui/Badge';
import ProgressBar from '../../components/ui/ProgressBar';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';

export default function PortalPage() {
  const { user } = useAuthStore();

  const { data, isLoading } = useQuery({
    queryKey: ['portal-projects'],
    queryFn: () => getProjects({}),
    select: (res) => res.data?.data?.projects || [],
  });

  const projects = data || [];

  if (isLoading) return <PageLoader />;

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      {/* Welcome */}
      <div>
        <h1 className="font-display font-bold text-2xl text-text-primary">
          Welcome, {user?.firstName || 'there'}.
        </h1>
        <p className="text-text-muted text-sm mt-1">
          Here is the current status of your projects.
        </p>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-surface border border-border rounded-xl p-4 text-center">
          <p className="text-2xl font-display font-bold text-text-primary">{projects.length}</p>
          <p className="text-xs text-text-muted mt-1">Active Projects</p>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4 text-center">
          <p className="text-2xl font-display font-bold text-success">
            {projects.filter((p) => p.status === 'ACTIVE').length}
          </p>
          <p className="text-xs text-text-muted mt-1">In Progress</p>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4 text-center">
          <p className="text-2xl font-display font-bold text-text-muted">
            {projects.filter((p) => p.status === 'COMPLETED').length}
          </p>
          <p className="text-xs text-text-muted mt-1">Completed</p>
        </div>
      </div>

      {/* Projects */}
      <div>
        <h2 className="font-semibold text-text-primary mb-4">Your Projects</h2>
        {projects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No projects assigned"
            description="Your projects will appear here once your team sets them up."
          />
        ) : (
          <div className="space-y-4">
            {projects.map((project) => {
              const progress = project.progress || project.completionPercentage || 0;
              return (
                <Link
                  key={project.id}
                  to={`/portal/${project.id}`}
                  className="block bg-surface border border-border rounded-xl p-5 hover:border-border-2 transition-colors group"
                >
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div>
                      <h3 className="font-semibold text-text-primary group-hover:text-accent transition-colors">
                        {project.name}
                      </h3>
                      {project.description && (
                        <p className="text-sm text-text-muted mt-1 line-clamp-1">{project.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Badge variant={
                        { ACTIVE: 'success', PLANNING: 'info', ON_HOLD: 'warning', COMPLETED: 'default' }[project.status] || 'default'
                      }>
                        {project.status?.replace('_', ' ')}
                      </Badge>
                      <ArrowRight size={15} className="text-text-muted group-hover:text-accent transition-colors" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs text-text-muted">
                      <span>Progress</span>
                      <span>{Math.round(progress)}%</span>
                    </div>
                    <ProgressBar value={progress} max={100} height="h-2" color={progress >= 75 ? 'success' : 'accent'} />
                  </div>
                  <div className="flex items-center gap-4 mt-4 text-xs text-text-muted">
                    {project.deadline && (
                      <span className="flex items-center gap-1">
                        <Calendar size={11} /> Due {new Date(project.deadline).toLocaleDateString()}
                      </span>
                    )}
                    {project.task_count !== undefined && (
                      <span className="flex items-center gap-1">
                        <CheckSquare size={11} /> {project.task_count} tasks
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
