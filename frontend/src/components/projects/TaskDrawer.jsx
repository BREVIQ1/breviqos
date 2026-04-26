import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Clock, MessageSquare, Activity, AlignLeft, Plus, Send } from 'lucide-react';
import Drawer from '../ui/Drawer';
import Avatar from '../ui/Avatar';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Select from '../ui/Select';
import Input from '../ui/Input';
import MarkdownEditor from '../ui/MarkdownEditor';
import { EmptyState } from '../ui/index';
import {
  updateTask, getTaskComments, addTaskComment,
  getTaskTimeLogs, addTimeLog, deleteTimeLog,
} from '../../api/tasks.api';
import { getProjectMembers } from '../../api/projects.api';
import useAuthStore from '../../store/authStore';
import useUiStore from '../../store/uiStore';

const STATUS_OPTIONS = [
  { value: 'BACKLOG', label: 'Backlog' },
  { value: 'TODO', label: 'To Do' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'IN_REVIEW', label: 'In Review' },
  { value: 'DONE', label: 'Done' },
  { value: 'BLOCKED', label: 'Blocked' },
];

const PRIORITY_OPTIONS = [
  { value: 'CRITICAL', label: 'Critical' },
  { value: 'HIGH', label: 'High' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'LOW', label: 'Low' },
];

const TYPE_OPTIONS = [
  { value: 'STORY', label: 'Story' },
  { value: 'BUG', label: 'Bug' },
  { value: 'TASK', label: 'Task' },
  { value: 'SPIKE', label: 'Spike' },
];

const STORY_POINTS_OPTIONS = [
  { value: '', label: '? (unestimated)' },
  { value: '1', label: '1' },
  { value: '2', label: '2' },
  { value: '3', label: '3' },
  { value: '5', label: '5' },
  { value: '8', label: '8' },
  { value: '13', label: '13' },
];

const TABS = ['Description', 'Time Logs', 'Comments', 'Activity'];

export default function TaskDrawer({ task, projectId, open, onClose }) {
  const { user } = useAuthStore();
  const { addToast } = useUiStore();
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState('Description');
  const [editingTitle, setEditingTitle] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [newComment, setNewComment] = useState('');
  const [isInternal, setIsInternal] = useState(true);
  const [timeForm, setTimeForm] = useState({ date: new Date().toISOString().split('T')[0], hours: '', description: '' });
  const [showTimeForm, setShowTimeForm] = useState(false);

  useEffect(() => {
    if (task) {
      setTitle(task.title || '');
      setDescription(task.description || '');
    }
  }, [task]);

  const { data: membersData } = useQuery({
    queryKey: ['project-members', projectId],
    queryFn: () => getProjectMembers(projectId),
    enabled: !!projectId && open,
  });

  const { data: commentsData, refetch: refetchComments } = useQuery({
    queryKey: ['task-comments', task?.id],
    queryFn: () => getTaskComments(task.id),
    enabled: !!task?.id && open && activeTab === 'Comments',
  });

  const { data: timeLogsData, refetch: refetchTimeLogs } = useQuery({
    queryKey: ['task-timelogs', task?.id],
    queryFn: () => getTaskTimeLogs(task.id),
    enabled: !!task?.id && open && activeTab === 'Time Logs',
  });

  const updateMutation = useMutation({
    mutationFn: (data) => updateTask(task.id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] });
      addToast('success', 'Task updated');
    },
    onError: () => addToast('error', 'Failed to update task'),
  });

  const commentMutation = useMutation({
    mutationFn: () => addTaskComment(task.id, newComment, isInternal),
    onSuccess: () => {
      setNewComment('');
      refetchComments();
    },
    onError: () => addToast('error', 'Failed to add comment'),
  });

  const timeLogMutation = useMutation({
    mutationFn: () => addTimeLog(task.id, timeForm),
    onSuccess: () => {
      setTimeForm({ date: new Date().toISOString().split('T')[0], hours: '', description: '' });
      setShowTimeForm(false);
      refetchTimeLogs();
      addToast('success', 'Time logged');
    },
    onError: () => addToast('error', 'Failed to log time'),
  });

  const deleteTimeMutation = useMutation({
    mutationFn: (logId) => deleteTimeLog(logId),
    onSuccess: () => refetchTimeLogs(),
  });

  const members = membersData?.data || [];
  const comments = commentsData?.data || [];
  const timeLogs = timeLogsData?.data || [];

  const memberOptions = members.map((m) => ({
    value: m.user_id,
    label: `${m.user.first_name} ${m.user.last_name}`,
  }));

  if (!task) return null;

  return (
    <Drawer open={open} onClose={onClose} title="" width="max-w-2xl">
      <div className="p-5 flex flex-col gap-4">
        {/* Title */}
        <div>
          {editingTitle ? (
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => {
                setEditingTitle(false);
                if (title !== task.title) updateMutation.mutate({ title });
              }}
              onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
              className="w-full bg-transparent border-b border-accent text-xl font-display font-bold text-text-primary focus:outline-none pb-1"
            />
          ) : (
            <h2
              className="text-xl font-display font-bold text-text-primary cursor-text hover:text-white"
              onClick={() => setEditingTitle(true)}
            >
              {title}
            </h2>
          )}
        </div>

        {/* Status + meta row */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Select
            label="Status"
            value={task.status}
            options={STATUS_OPTIONS}
            onChange={(e) => updateMutation.mutate({ status: e.target.value })}
          />
          <Select
            label="Priority"
            value={task.priority}
            options={PRIORITY_OPTIONS}
            onChange={(e) => updateMutation.mutate({ priority: e.target.value })}
          />
          <Select
            label="Type"
            value={task.type}
            options={TYPE_OPTIONS}
            onChange={(e) => updateMutation.mutate({ type: e.target.value })}
          />
          <Select
            label="Points"
            value={task.story_points?.toString() || ''}
            options={STORY_POINTS_OPTIONS}
            onChange={(e) => updateMutation.mutate({ storyPoints: e.target.value ? parseInt(e.target.value) : null })}
          />
        </div>

        {/* Assignee + Due date */}
        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Assignee"
            value={task.assignee_id || ''}
            options={[{ value: '', label: 'Unassigned' }, ...memberOptions]}
            onChange={(e) => updateMutation.mutate({ assigneeId: e.target.value || null })}
          />
          <Input
            label="Due Date"
            type="date"
            value={task.due_date || ''}
            onChange={(e) => updateMutation.mutate({ dueDate: e.target.value || null })}
          />
        </div>

        {/* Time summary */}
        <div className="flex gap-4 text-sm">
          <div className="text-text-muted">
            Estimated: <span className="text-text-primary font-mono">{task.estimated_hours || 0}h</span>
          </div>
          <div className="text-text-muted">
            Logged: <span className="text-text-primary font-mono">
              {(timeLogs.reduce((s, l) => s + parseFloat(l.hours), 0)).toFixed(1)}h
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-border">
          <div className="flex gap-1">
            {TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-2 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab
                    ? 'border-accent text-accent'
                    : 'border-transparent text-text-muted hover:text-text-secondary'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Tab content */}
        {activeTab === 'Description' && (
          <MarkdownEditor
            value={description}
            onChange={(v) => setDescription(v)}
            placeholder="Add a description..."
          />
        )}

        {activeTab === 'Time Logs' && (
          <div className="flex flex-col gap-3">
            {timeLogs.length === 0 && !showTimeForm && (
              <EmptyState message="No time logged yet" />
            )}
            {timeLogs.map((log) => (
              <div key={log.id} className="flex items-center justify-between bg-surface-2 rounded-lg p-3 text-sm">
                <div>
                  <span className="font-mono text-accent">{log.hours}h</span>
                  <span className="text-text-muted ml-2">{log.date}</span>
                  {log.description && (
                    <p className="text-text-secondary mt-0.5">{log.description}</p>
                  )}
                </div>
                {log.user_id === user?.id && !log.approved_at && (
                  <button
                    onClick={() => deleteTimeMutation.mutate(log.id)}
                    className="text-xs text-danger hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
            {showTimeForm ? (
              <div className="bg-surface-2 rounded-lg p-3 flex flex-col gap-2">
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label="Date"
                    type="date"
                    value={timeForm.date}
                    onChange={(e) => setTimeForm((p) => ({ ...p, date: e.target.value }))}
                  />
                  <Input
                    label="Hours"
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="24"
                    value={timeForm.hours}
                    onChange={(e) => setTimeForm((p) => ({ ...p, hours: e.target.value }))}
                    placeholder="e.g. 2.5"
                  />
                </div>
                <Input
                  label="Description"
                  value={timeForm.description}
                  onChange={(e) => setTimeForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="What did you work on?"
                />
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => timeLogMutation.mutate()} loading={timeLogMutation.isPending}>
                    Log Time
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setShowTimeForm(false)}>Cancel</Button>
                </div>
              </div>
            ) : (
              <Button size="sm" variant="secondary" onClick={() => setShowTimeForm(true)}>
                <Plus size={14} /> Log Time
              </Button>
            )}
          </div>
        )}

        {activeTab === 'Comments' && (
          <div className="flex flex-col gap-3">
            {comments.map((c) => (
              <div key={c.id} className="flex gap-3">
                <Avatar
                  name={`${c.author.first_name} ${c.author.last_name}`}
                  src={c.author.avatar_url}
                  size="sm"
                />
                <div className="flex-1 bg-surface-2 rounded-lg p-3 text-sm">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-text-primary">
                      {c.author.first_name} {c.author.last_name}
                    </span>
                    <span className="text-xs text-text-muted">
                      {new Date(c.created_at).toLocaleDateString()}
                    </span>
                    {c.is_internal && (
                      <Badge variant="warning" size="sm">Internal</Badge>
                    )}
                  </div>
                  <p className="text-text-secondary">{c.body}</p>
                </div>
              </div>
            ))}
            {comments.length === 0 && <EmptyState message="No comments yet" />}
            <div className="flex flex-col gap-2 mt-2">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Add a comment..."
                rows={3}
                className="w-full bg-surface-2 border border-border-2 rounded-lg p-3 text-sm text-text-primary placeholder-text-muted resize-none focus:outline-none focus:border-accent"
              />
              <div className="flex items-center justify-between">
                {user?.role !== 'CLIENT' && (
                  <label className="flex items-center gap-2 text-xs text-text-muted cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isInternal}
                      onChange={(e) => setIsInternal(e.target.checked)}
                      className="accent-accent"
                    />
                    Internal (hidden from client)
                  </label>
                )}
                <Button
                  size="sm"
                  onClick={() => commentMutation.mutate()}
                  loading={commentMutation.isPending}
                  disabled={!newComment.trim()}
                >
                  <Send size={13} /> Post
                </Button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Activity' && (
          <div className="text-sm text-text-muted text-center py-8">
            <Activity size={32} className="mx-auto mb-2 opacity-40" />
            Activity history for this task
          </div>
        )}
      </div>
    </Drawer>
  );
}
