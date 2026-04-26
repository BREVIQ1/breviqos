import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Plus,
  FolderKanban,
  Search,
  Filter,
  Calendar,
  Users,
  MoreHorizontal,
  Archive,
} from 'lucide-react';
import { getProjects, createProject, archiveProject } from '../../api/projects.api';
import client from '../../api/client';
import useAuthStore from '../../store/authStore';
import useUiStore from '../../store/uiStore';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import ProgressBar from '../../components/ui/ProgressBar';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/LoadingSpinner';

const STATUS_VARIANTS = {
  ACTIVE: 'success',
  PLANNING: 'info',
  ON_HOLD: 'warning',
  COMPLETED: 'default',
  ARCHIVED: 'default',
};

function ProjectCard({ project, onArchive, canManage }) {
  const [showMenu, setShowMenu] = useState(false);
  const progress = project.progress || project.completionPercentage || 0;

  return (
    <div className="bg-surface border border-border rounded-xl p-5 hover:border-border-2 transition-colors group">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: (project.color || '#6366F1') + '20' }}
          >
            <FolderKanban size={18} style={{ color: project.color || '#6366F1' }} />
          </div>
          <div>
            <Link
              to={`/projects/${project.id}`}
              className="font-semibold text-text-primary hover:text-accent transition-colors line-clamp-1"
            >
              {project.name}
            </Link>
            {project.client_name && (
              <p className="text-xs text-text-muted">{project.client_name}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={STATUS_VARIANTS[project.status] || 'default'}>
            {project.status?.replace('_', ' ')}
          </Badge>
          {canManage && (
            <div className="relative">
              <button
                onClick={() => setShowMenu((v) => !v)}
                className="w-7 h-7 flex items-center justify-center rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-2 transition-colors opacity-0 group-hover:opacity-100"
              >
                <MoreHorizontal size={14} />
              </button>
              {showMenu && (
                <div className="absolute right-0 top-full mt-1 bg-surface border border-border rounded-lg shadow-xl z-10 py-1 w-36">
                  <Link
                    to={`/projects/${project.id}`}
                    className="flex items-center gap-2 px-3 py-2 text-sm text-text-secondary hover:bg-surface-2 hover:text-text-primary transition-colors"
                    onClick={() => setShowMenu(false)}
                  >
                    View Project
                  </Link>
                  <button
                    onClick={() => { onArchive(project.id); setShowMenu(false); }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-danger hover:bg-surface-2 transition-colors"
                  >
                    <Archive size={13} /> Archive
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {project.description && (
        <p className="text-sm text-text-muted mb-3 line-clamp-2">{project.description}</p>
      )}

      <div className="space-y-2 mb-4">
        <div className="flex items-center justify-between text-xs text-text-muted">
          <span>Progress</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <ProgressBar value={progress} max={100} color={progress >= 75 ? 'success' : progress >= 40 ? 'accent' : 'warning'} />
      </div>

      <div className="flex items-center justify-between text-xs text-text-muted">
        <div className="flex items-center gap-1">
          <Users size={12} />
          <span>{project.member_count || 0} members</span>
        </div>
        {project.deadline && (
          <div className="flex items-center gap-1">
            <Calendar size={12} />
            <span>{new Date(project.deadline).toLocaleDateString()}</span>
          </div>
        )}
        {project.task_count !== undefined && (
          <span>{project.task_count} tasks</span>
        )}
      </div>
    </div>
  );
}

function CreateProjectModal({ open, onClose }) {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { addToast } = useUiStore();
  const emptyForm = { name: '', description: '', clientId: '', status: 'PLANNING', deadline: '' };
  const [form, setForm] = useState(emptyForm);

  const { data: clients = [] } = useQuery({
    queryKey: ['clients'],
    queryFn: () => client.get('/clients'),
    select: (res) => res.data?.data?.clients || [],
    enabled: open && user?.role === 'PARTNER',
  });

  const { mutate, isPending } = useMutation({
    mutationFn: createProject,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      addToast('success', 'Project created successfully');
      onClose();
      setForm(emptyForm);
    },
    onError: (err) => {
      addToast('danger', err.response?.data?.error?.message || 'Failed to create project');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      description: form.description || undefined,
      status: form.status,
      deadline: form.deadline || undefined,
      clientId: form.clientId || undefined,
    };
    mutate(payload);
  };

  return (
    <Modal open={open} onClose={onClose} title="New Project">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Project Name *</label>
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g., Brand Strategy Q1"
            className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
          />
        </div>
        {user?.role === 'PARTNER' && (
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Client</label>
            <select
              value={form.clientId}
              onChange={(e) => setForm({ ...form, clientId: e.target.value })}
              className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors"
            >
              <option value="">No client</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Description</label>
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Brief description..."
            rows={3}
            className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors resize-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors"
            >
              <option value="PLANNING">Planning</option>
              <option value="ACTIVE">Active</option>
              <option value="ON_HOLD">On Hold</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Deadline</label>
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors"
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} type="button">Cancel</Button>
          <Button type="submit" loading={isPending}>Create Project</Button>
        </div>
      </form>
    </Modal>
  );
}

export default function ProjectsPage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const { addToast } = useUiStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const canManage = ['PARTNER', 'PROJECT_MANAGER'].includes(user?.role);

  const { data, isLoading } = useQuery({
    queryKey: ['projects', { search, status: statusFilter }],
    queryFn: () => getProjects({ search: search || undefined, status: statusFilter || undefined }),
    select: (res) => res.data?.data,
  });

  const archiveMutation = useMutation({
    mutationFn: archiveProject,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      addToast('success', 'Project archived');
    },
    onError: () => addToast('danger', 'Failed to archive project'),
  });

  const projects = data?.projects || data || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl text-text-primary">Projects</h1>
          <p className="text-text-muted text-sm mt-0.5">{projects.length} total</p>
        </div>
        {canManage && (
          <Button icon={Plus} onClick={() => setShowCreate(true)}>
            New Project
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects..."
            className="w-full bg-surface border border-border rounded-lg pl-9 pr-4 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-text-muted" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors"
          >
            <option value="">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="PLANNING">Planning</option>
            <option value="ON_HOLD">On Hold</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <PageLoader />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects found"
          description={search ? 'Try adjusting your search.' : 'Create your first project to get started.'}
          action={canManage && <Button icon={Plus} onClick={() => setShowCreate(true)}>New Project</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onArchive={archiveMutation.mutate}
              canManage={canManage}
            />
          ))}
        </div>
      )}

      <CreateProjectModal open={showCreate} onClose={() => setShowCreate(false)} />
    </div>
  );
}
