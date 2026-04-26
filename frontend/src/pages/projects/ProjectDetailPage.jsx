import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Plus,
  Users,
  Calendar,
  BarChart2,
  List,
  Layers,
  Settings2,
  CheckSquare,
  Clock,
  TrendingUp,
  Play,
  Flag,
} from 'lucide-react';
import {
  getProject,
  getProjectStats,
  getProjectMembers,
  getSprints,
  getEpics,
  startSprint,
  completeSprint,
  createSprint,
  createEpic,
} from '../../api/projects.api';
import { getTasks, createTask, updateTaskStatus } from '../../api/tasks.api';
import useAuthStore from '../../store/authStore';
import useUiStore from '../../store/uiStore';
import TaskDetailPanel from '../../components/tasks/TaskDetailPanel';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import ProgressBar from '../../components/ui/ProgressBar';
import StatCard from '../../components/ui/StatCard';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];

const STATUS_COLORS = {
  TODO: 'text-text-muted',
  IN_PROGRESS: 'text-info',
  IN_REVIEW: 'text-warning',
  DONE: 'text-success',
  BLOCKED: 'text-danger',
};

const STATUS_VARIANTS = {
  TODO: 'default',
  IN_PROGRESS: 'info',
  IN_REVIEW: 'warning',
  DONE: 'success',
  BLOCKED: 'danger',
};

const PRIORITY_VARIANTS = {
  LOW: 'success',
  MEDIUM: 'warning',
  HIGH: 'danger',
  CRITICAL: 'danger',
};

function TaskColumn({ status, tasks, onStatusChange, canEdit, onTaskClick }) {
  return (
    <div className="bg-surface border border-border rounded-xl p-4 flex flex-col gap-3 min-w-[220px] flex-1">
      <div className="flex items-center justify-between">
        <h3 className={`text-sm font-semibold ${STATUS_COLORS[status] || 'text-text-secondary'}`}>
          {status.replace('_', ' ')}
        </h3>
        <span className="text-xs bg-surface-2 text-text-muted rounded-full px-2 py-0.5">
          {tasks.length}
        </span>
      </div>
      <div className="space-y-2 flex-1">
        {tasks.map((task) => (
          <div
            key={task.id}
            onClick={() => onTaskClick(task.id)}
            className="bg-surface-2 border border-border rounded-lg p-3 hover:border-accent/50 hover:bg-surface-2 transition-colors cursor-pointer group"
          >
            <p className="text-sm text-text-primary font-medium leading-snug mb-2 group-hover:text-accent transition-colors">{task.title}</p>
            <div className="flex items-center justify-between gap-2">
              <Badge variant={PRIORITY_VARIANTS[task.priority] || 'default'} className="text-[10px]">
                {task.priority}
              </Badge>
              <div className="flex items-center gap-2">
                {task.assignee_name && (
                  <span className="text-[10px] text-text-muted truncate max-w-[80px]">{task.assignee_name.split(' ')[0]}</span>
                )}
                {canEdit && (
                  <select
                    value={task.status}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => { e.stopPropagation(); onStatusChange(task.id, e.target.value); }}
                    className="text-xs bg-transparent text-text-muted border-none focus:outline-none cursor-pointer"
                  >
                    {TASK_STATUSES.map((s) => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </div>
        ))}
        {tasks.length === 0 && (
          <div className="flex items-center justify-center py-6 text-text-muted text-xs">
            No tasks
          </div>
        )}
      </div>
    </div>
  );
}

function CreateTaskModal({ open, onClose, projectId, sprints, epics }) {
  const queryClient = useQueryClient();
  const { addToast } = useUiStore();
  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'MEDIUM',
    status: 'TODO',
    sprintId: '',
    epicId: '',
    estimatedHours: '',
    dueDate: '',
  });

  const { mutate, isPending } = useMutation({
    mutationFn: createTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
      addToast('success', 'Task created');
      onClose();
    },
    onError: (err) => addToast('danger', err.response?.data?.message || 'Failed to create task'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    mutate({ ...form, projectId, estimatedHours: form.estimatedHours ? Number(form.estimatedHours) : undefined });
  };

  return (
    <Modal open={open} onClose={onClose} title="New Task" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Title *</label>
          <input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Task title"
            className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Description</label>
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Task description..."
            rows={3}
            className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors resize-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Priority</label>
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors"
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors"
            >
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Sprint</label>
            <select
              value={form.sprintId}
              onChange={(e) => setForm({ ...form, sprintId: e.target.value })}
              className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors"
            >
              <option value="">No sprint</option>
              {(sprints || []).map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Epic</label>
            <select
              value={form.epicId}
              onChange={(e) => setForm({ ...form, epicId: e.target.value })}
              className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors"
            >
              <option value="">No epic</option>
              {(epics || []).map((e) => (
                <option key={e.id} value={e.id}>{e.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Est. Hours</label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={form.estimatedHours}
              onChange={(e) => setForm({ ...form, estimatedHours: e.target.value })}
              placeholder="0"
              className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Due Date</label>
            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors"
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} type="button">Cancel</Button>
          <Button type="submit" loading={isPending}>Create Task</Button>
        </div>
      </form>
    </Modal>
  );
}

export default function ProjectDetailPage() {
  const { id } = useParams();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const { addToast } = useUiStore();
  const [activeTab, setActiveTab] = useState('board');
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [newSprintName, setNewSprintName] = useState('');
  const [showSprintInput, setShowSprintInput] = useState(false);
  const [newEpicTitle, setNewEpicTitle] = useState('');
  const [showEpicInput, setShowEpicInput] = useState(false);

  const canManage = ['PARTNER', 'PROJECT_MANAGER'].includes(user?.role);

  const { data: project, isLoading: projectLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: () => getProject(id),
    select: (res) => res.data?.data?.project,
  });

  const { data: stats } = useQuery({
    queryKey: ['project-stats', id],
    queryFn: () => getProjectStats(id),
    select: (res) => res.data?.data,
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks', id],
    queryFn: () => getTasks({ project_id: id }),
    select: (res) => {
      const d = res.data?.data;
      return d?.tasks || [];
    },
  });

  const { data: sprints = [] } = useQuery({
    queryKey: ['sprints', id],
    queryFn: () => getSprints(id),
    select: (res) => {
      const d = res.data?.data;
      return d?.sprints || [];
    },
  });

  const { data: epics = [] } = useQuery({
    queryKey: ['epics', id],
    queryFn: () => getEpics(id),
    select: (res) => {
      const d = res.data?.data;
      return d?.epics || [];
    },
  });

  const { data: members = [] } = useQuery({
    queryKey: ['project-members', id],
    queryFn: () => getProjectMembers(id),
    select: (res) => {
      const d = res.data?.data;
      return d?.members || [];
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ taskId, status }) => updateTaskStatus(taskId, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks', id] }),
    onError: () => addToast('danger', 'Failed to update task status'),
  });

  const startSprintMutation = useMutation({
    mutationFn: (sprintId) => startSprint(id, sprintId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sprints', id] });
      addToast('success', 'Sprint started');
    },
    onError: () => addToast('danger', 'Failed to start sprint'),
  });

  const completeSprintMutation = useMutation({
    mutationFn: (sprintId) => completeSprint(id, sprintId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sprints', id] });
      addToast('success', 'Sprint completed');
    },
    onError: () => addToast('danger', 'Failed to complete sprint'),
  });

  if (projectLoading) return <PageLoader />;
  if (!project) return <div className="p-6 text-text-muted">Project not found.</div>;

  const tasksByStatus = TASK_STATUSES.reduce((acc, status) => {
    acc[status] = tasks.filter((t) => t.status === status);
    return acc;
  }, {});

  const tabs = [
    { id: 'board', label: 'Board', icon: List },
    { id: 'sprints', label: 'Sprints', icon: Play },
    { id: 'epics', label: 'Epics', icon: Layers },
    { id: 'members', label: 'Members', icon: Users },
    { id: 'stats', label: 'Stats', icon: BarChart2 },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <Link
          to="/projects"
          className="flex items-center gap-1.5 text-sm text-text-muted hover:text-text-primary transition-colors mb-3"
        >
          <ArrowLeft size={14} /> Back to Projects
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: (project.color || '#6366F1') + '20' }}
            >
              <Settings2 size={20} style={{ color: project.color || '#6366F1' }} />
            </div>
            <div>
              <h1 className="font-display font-bold text-2xl text-text-primary">{project.name}</h1>
              {project.client_name && (
                <p className="text-text-muted text-sm">{project.client_name}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={
              { ACTIVE: 'success', PLANNING: 'info', ON_HOLD: 'warning', COMPLETED: 'default' }[project.status] || 'default'
            }>
              {project.status}
            </Badge>
            {canManage && (
              <Button icon={Plus} size="sm" onClick={() => setShowCreateTask(true)}>
                Add Task
              </Button>
            )}
          </div>
        </div>
        {project.description && (
          <p className="text-text-muted text-sm mt-3 max-w-2xl">{project.description}</p>
        )}
        <div className="mt-4">
          <ProgressBar
            value={project.progress || project.completionPercentage || 0}
            max={100}
            height="h-2"
            color="accent"
          />
          <p className="text-xs text-text-muted mt-1">{Math.round(project.progress || 0)}% complete</p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Tasks" value={tasks.length} icon={CheckSquare} color="accent" />
        <StatCard label="Completed" value={tasksByStatus.DONE?.length || 0} icon={Flag} color="success" />
        <StatCard label="In Progress" value={tasksByStatus.IN_PROGRESS?.length || 0} icon={Clock} color="info" />
        <StatCard label="Team Size" value={members.length} icon={Users} color="warning" />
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
                  activeTab === tab.id
                    ? 'border-accent text-accent'
                    : 'border-transparent text-text-muted hover:text-text-primary'
                }`}
              >
                <Icon size={14} />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'board' && (
        <div className="overflow-x-auto">
          <div className="flex gap-4 min-w-max pb-4">
            {TASK_STATUSES.map((status) => (
              <TaskColumn
                key={status}
                status={status}
                tasks={tasksByStatus[status] || []}
                onStatusChange={(taskId, newStatus) =>
                  updateStatusMutation.mutate({ taskId, status: newStatus })
                }
                canEdit={canManage}
                onTaskClick={setSelectedTaskId}
              />
            ))}
          </div>
        </div>
      )}

      {activeTab === 'sprints' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-text-primary">Sprints</h2>
            {canManage && (
              showSprintInput ? (
                <form
                  className="flex items-center gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newSprintName.trim()) return;
                    createSprint(id, { name: newSprintName.trim() }).then(() => {
                      queryClient.invalidateQueries({ queryKey: ['sprints', id] });
                      addToast('success', 'Sprint created');
                      setNewSprintName('');
                      setShowSprintInput(false);
                    }).catch(() => addToast('danger', 'Failed to create sprint'));
                  }}
                >
                  <input
                    autoFocus
                    value={newSprintName}
                    onChange={(e) => setNewSprintName(e.target.value)}
                    placeholder="Sprint name..."
                    className="bg-surface-2 border border-border rounded-lg px-3 py-1.5 text-sm text-text-primary focus:outline-none focus:border-accent"
                  />
                  <Button type="submit" size="sm">Add</Button>
                  <Button type="button" size="sm" variant="secondary" onClick={() => { setShowSprintInput(false); setNewSprintName(''); }}>Cancel</Button>
                </form>
              ) : (
                <Button icon={Plus} size="sm" onClick={() => setShowSprintInput(true)}>New Sprint</Button>
              )
            )}
          </div>
          {sprints.length === 0 ? (
            <EmptyState icon={Play} title="No sprints" description="Create your first sprint to organize tasks." />
          ) : (
            <div className="space-y-3">
              {sprints.map((sprint) => (
                <div key={sprint.id} className="bg-surface border border-border rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-text-primary">{sprint.name}</h3>
                    <div className="flex items-center gap-2">
                      <Badge variant={
                        { ACTIVE: 'success', PLANNED: 'info', COMPLETED: 'default' }[sprint.status] || 'default'
                      }>
                        {sprint.status}
                      </Badge>
                      {canManage && sprint.status === 'PLANNED' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => startSprintMutation.mutate(sprint.id)}
                        >
                          Start Sprint
                        </Button>
                      )}
                      {canManage && sprint.status === 'ACTIVE' && (
                        <Button
                          size="sm"
                          variant="success"
                          onClick={() => completeSprintMutation.mutate(sprint.id)}
                        >
                          Complete
                        </Button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-text-muted">
                    {sprint.start_date && <span>Start: {new Date(sprint.start_date).toLocaleDateString()}</span>}
                    {sprint.end_date && <span>End: {new Date(sprint.end_date).toLocaleDateString()}</span>}
                    <span>{sprint.task_count || 0} tasks</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'epics' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-text-primary">Epics</h2>
            {canManage && (
              showEpicInput ? (
                <form
                  className="flex items-center gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newEpicTitle.trim()) return;
                    createEpic(id, { title: newEpicTitle.trim() }).then(() => {
                      queryClient.invalidateQueries({ queryKey: ['epics', id] });
                      addToast('success', 'Epic created');
                      setNewEpicTitle('');
                      setShowEpicInput(false);
                    }).catch(() => addToast('danger', 'Failed to create epic'));
                  }}
                >
                  <input
                    autoFocus
                    value={newEpicTitle}
                    onChange={(e) => setNewEpicTitle(e.target.value)}
                    placeholder="Epic title..."
                    className="bg-surface-2 border border-border rounded-lg px-3 py-1.5 text-sm text-text-primary focus:outline-none focus:border-accent"
                  />
                  <Button type="submit" size="sm">Add</Button>
                  <Button type="button" size="sm" variant="secondary" onClick={() => { setShowEpicInput(false); setNewEpicTitle(''); }}>Cancel</Button>
                </form>
              ) : (
                <Button icon={Plus} size="sm" onClick={() => setShowEpicInput(true)}>New Epic</Button>
              )
            )}
          </div>
          {epics.length === 0 ? (
            <EmptyState icon={Layers} title="No epics" description="Epics group related tasks into larger features." />
          ) : (
            <div className="space-y-3">
              {epics.map((epic) => (
                <div key={epic.id} className="bg-surface border border-border rounded-xl p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-semibold text-text-primary">{epic.title}</h3>
                      {epic.description && (
                        <p className="text-sm text-text-muted mt-1">{epic.description}</p>
                      )}
                    </div>
                    <Badge variant={
                      { ACTIVE: 'success', PLANNING: 'info', COMPLETED: 'default' }[epic.status] || 'default'
                    }>
                      {epic.status || 'ACTIVE'}
                    </Badge>
                  </div>
                  {epic.progress !== undefined && (
                    <div className="mt-3">
                      <ProgressBar value={epic.progress} max={100} height="h-1.5" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'members' && (
        <div className="space-y-4">
          <h2 className="font-semibold text-text-primary">Team Members ({members.length})</h2>
          {members.length === 0 ? (
            <EmptyState icon={Users} title="No members" description="Add team members to this project." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {members.map((member) => {
                const name = member.first_name
                  ? `${member.first_name} ${member.last_name || ''}`.trim()
                  : member.email || 'Unknown';
                const initial = (member.first_name || member.email || 'U')[0].toUpperCase();
                return (
                  <div key={member.id || member.user_id} className="bg-surface border border-border rounded-xl p-4 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-semibold text-accent">{initial}</span>
                    </div>
                    <div>
                      <p className="font-medium text-text-primary text-sm">{name}</p>
                      <p className="text-xs text-text-muted">{member.role_on_project || member.role || ''}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'stats' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatCard
              label="Completion Rate"
              value={`${Math.round((tasksByStatus.DONE?.length / Math.max(tasks.length, 1)) * 100)}%`}
              icon={TrendingUp}
              color="success"
            />
            <StatCard
              label="Total Hours Logged"
              value={`${parseFloat(stats?.totalHours || 0).toFixed(1)}h`}
              icon={Clock}
              color="info"
            />
            <StatCard
              label="Blocked Tasks"
              value={tasks.filter((t) => t.status === 'BLOCKED').length}
              icon={Flag}
              color="danger"
            />
          </div>
          <div className="bg-surface border border-border rounded-xl p-5">
            <h3 className="font-semibold text-text-primary mb-4">Task Status Distribution</h3>
            <div className="space-y-3">
              {TASK_STATUSES.map((status) => {
                const count = tasksByStatus[status]?.length || 0;
                const pct = tasks.length > 0 ? (count / tasks.length) * 100 : 0;
                return (
                  <div key={status} className="flex items-center gap-3">
                    <span className="text-xs text-text-muted w-24 flex-shrink-0">{status.replace('_', ' ')}</span>
                    <div className="flex-1">
                      <ProgressBar value={pct} max={100} height="h-2" color={STATUS_VARIANTS[status] === 'success' ? 'success' : STATUS_VARIANTS[status] === 'info' ? 'info' : STATUS_VARIANTS[status] === 'warning' ? 'warning' : 'accent'} />
                    </div>
                    <span className="text-xs text-text-muted w-12 text-right">{count} ({Math.round(pct)}%)</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <CreateTaskModal
        open={showCreateTask}
        onClose={() => setShowCreateTask(false)}
        projectId={id}
        sprints={sprints}
        epics={epics}
      />

      <TaskDetailPanel
        taskId={selectedTaskId}
        projectMembers={members}
        onClose={() => setSelectedTaskId(null)}
      />
    </div>
  );
}
