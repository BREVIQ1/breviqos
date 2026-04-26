import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Calendar,
  Clock,
  User,
  Users,
  Flag,
  MessageSquare,
  Plus,
  Trash2,
  ChevronDown,
  Activity,
  Send,
  Timer,
} from 'lucide-react';
import { getTask, addTaskComment, deleteTaskComment, addTimeLog } from '../../api/tasks.api';
import useAuthStore from '../../store/authStore';
import useUiStore from '../../store/uiStore';
import Badge from '../ui/Badge';
import ProgressBar from '../ui/ProgressBar';

const STATUS_VARIANTS = {
  TODO: 'default', IN_PROGRESS: 'info', IN_REVIEW: 'warning', DONE: 'success', BLOCKED: 'danger', BACKLOG: 'default',
};
const PRIORITY_VARIANTS = {
  LOW: 'success', MEDIUM: 'warning', HIGH: 'danger', CRITICAL: 'danger',
};

function Avatar({ name, size = 'sm' }) {
  const initials = name
    ? name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : '?';
  const sz = size === 'sm' ? 'w-7 h-7 text-xs' : 'w-9 h-9 text-sm';
  return (
    <div className={`${sz} rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0`}>
      <span className="font-semibold text-accent">{initials}</span>
    </div>
  );
}

function CommentItem({ comment, taskId, currentUserId, onDeleted }) {
  const [confirm, setConfirm] = useState(false);
  const { addToast } = useUiStore();
  const queryClient = useQueryClient();
  const isOwn = comment.author_id === currentUserId;

  const deleteMutation = useMutation({
    mutationFn: () => deleteTaskComment(taskId, comment.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task-detail', taskId] });
      addToast('success', 'Comment deleted');
      onDeleted?.();
    },
    onError: () => addToast('danger', 'Failed to delete comment'),
  });

  const authorName = `${comment.first_name || ''} ${comment.last_name || ''}`.trim() || 'Unknown';

  return (
    <div className="flex gap-3 group">
      <Avatar name={authorName} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-text-primary">{authorName}</span>
            {comment.is_internal && (
              <span className="text-[10px] bg-warning/15 text-warning px-1.5 py-0.5 rounded font-medium">Internal</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-muted">
              {new Date(comment.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </span>
            {isOwn && !confirm && (
              <button
                onClick={() => setConfirm(true)}
                className="opacity-0 group-hover:opacity-100 text-text-muted hover:text-danger transition-all"
              >
                <Trash2 size={12} />
              </button>
            )}
            {isOwn && confirm && (
              <div className="flex items-center gap-1">
                <button onClick={() => deleteMutation.mutate()} className="text-xs text-danger hover:text-danger/80 font-medium">Delete</button>
                <span className="text-text-muted text-xs">·</span>
                <button onClick={() => setConfirm(false)} className="text-xs text-text-muted hover:text-text-primary">Cancel</button>
              </div>
            )}
          </div>
        </div>
        <div className="bg-surface-2 border border-border rounded-lg px-3 py-2">
          <p className="text-sm text-text-primary whitespace-pre-wrap">{comment.body}</p>
        </div>
      </div>
    </div>
  );
}

function TimeLogItem({ log }) {
  const name = `${log.first_name || ''} ${log.last_name || ''}`.trim();
  return (
    <div className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
      <Avatar name={name} size="sm" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <span className="text-sm text-text-primary">{name}</span>
          <span className="text-sm font-mono font-medium text-accent">{parseFloat(log.hours).toFixed(1)}h</span>
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs text-text-muted">
            {new Date(log.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
          {log.description && (
            <span className="text-xs text-text-muted truncate">· {log.description}</span>
          )}
          {log.is_billable && (
            <span className="text-[10px] bg-success/15 text-success px-1.5 py-0.5 rounded font-medium">Billable</span>
          )}
        </div>
      </div>
    </div>
  );
}

function LogTimeForm({ taskId, onSuccess }) {
  const { addToast } = useUiStore();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    hours: '',
    date: new Date().toISOString().split('T')[0],
    description: '',
    isBillable: true,
  });

  const { mutate, isPending } = useMutation({
    mutationFn: () => addTimeLog(taskId, { ...form, hours: parseFloat(form.hours) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task-detail', taskId] });
      addToast('success', 'Time logged');
      setForm({ hours: '', date: new Date().toISOString().split('T')[0], description: '', isBillable: true });
      onSuccess?.();
    },
    onError: () => addToast('danger', 'Failed to log time'),
  });

  return (
    <div className="bg-surface-2 border border-border rounded-lg p-3 space-y-3">
      <p className="text-xs font-medium text-text-secondary">Log Time</p>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-text-muted mb-1 block">Hours *</label>
          <input
            type="number"
            min="0.25"
            step="0.25"
            value={form.hours}
            onChange={(e) => setForm({ ...form, hours: e.target.value })}
            placeholder="0.0"
            className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
          />
        </div>
        <div>
          <label className="text-xs text-text-muted mb-1 block">Date *</label>
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors"
          />
        </div>
      </div>
      <input
        type="text"
        value={form.description}
        onChange={(e) => setForm({ ...form, description: e.target.value })}
        placeholder="What did you work on? (optional)"
        className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
      />
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={form.isBillable}
            onChange={(e) => setForm({ ...form, isBillable: e.target.checked })}
            className="rounded border-border accent-accent"
          />
          <span className="text-xs text-text-secondary">Billable</span>
        </label>
        <button
          onClick={() => form.hours && mutate()}
          disabled={!form.hours || isPending}
          className="flex items-center gap-1.5 text-xs bg-accent hover:bg-accent-hover disabled:opacity-50 text-white font-medium rounded-lg px-3 py-1.5 transition-colors"
        >
          <Timer size={12} /> {isPending ? 'Saving...' : 'Log Time'}
        </button>
      </div>
    </div>
  );
}

export default function TaskDetailPanel({ taskId, projectMembers = [], onClose }) {
  const { user } = useAuthStore();
  const { addToast } = useUiStore();
  const queryClient = useQueryClient();
  const [commentBody, setCommentBody] = useState('');
  const [showLogTime, setShowLogTime] = useState(false);
  const [activeSection, setActiveSection] = useState('comments');
  const commentRef = useRef(null);

  const { data, isLoading } = useQuery({
    queryKey: ['task-detail', taskId],
    queryFn: () => getTask(taskId),
    select: (res) => res.data?.data,
    enabled: !!taskId,
  });

  const task = data?.task;
  const comments = data?.comments || [];
  const timeLogs = data?.timeLogs || [];
  const activity = data?.activity || [];

  const addCommentMutation = useMutation({
    mutationFn: () => addTaskComment(taskId, commentBody, false),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task-detail', taskId] });
      setCommentBody('');
      addToast('success', 'Comment added');
    },
    onError: () => addToast('danger', 'Failed to add comment'),
  });

  // Total logged hours
  const loggedHours = timeLogs.reduce((sum, l) => sum + parseFloat(l.hours || 0), 0);
  const estimatedHours = parseFloat(task?.estimated_hours || 0);
  const progressPct = estimatedHours > 0 ? Math.min(100, (loggedHours / estimatedHours) * 100) : 0;

  // Key listener for Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <AnimatePresence>
      {taskId && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-black/40 z-40"
            onClick={onClose}
          />
          {/* Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 h-full w-full max-w-[620px] bg-surface border-l border-border z-50 flex flex-col shadow-2xl"
          >
            {isLoading ? (
              <div className="flex items-center justify-center h-full text-text-muted text-sm">Loading task...</div>
            ) : !task ? (
              <div className="flex items-center justify-center h-full text-text-muted text-sm">Task not found.</div>
            ) : (
              <>
                {/* Panel Header */}
                <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-border flex-shrink-0">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <Badge variant={STATUS_VARIANTS[task.status] || 'default'}>{task.status?.replace('_', ' ')}</Badge>
                      <Badge variant={PRIORITY_VARIANTS[task.priority] || 'default'}>{task.priority}</Badge>
                      {task.epic_title && (
                        <span
                          className="text-xs px-2 py-0.5 rounded-full font-medium"
                          style={{ backgroundColor: (task.epic_color || '#6366F1') + '25', color: task.epic_color || '#6366F1' }}
                        >
                          {task.epic_title}
                        </span>
                      )}
                    </div>
                    <h2 className="font-display font-bold text-lg text-text-primary leading-snug">{task.title}</h2>
                    {task.project_name && (
                      <p className="text-xs text-text-muted mt-1">{task.project_name} {task.sprint_name ? `· ${task.sprint_name}` : ''}</p>
                    )}
                  </div>
                  <button
                    onClick={onClose}
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-2 transition-colors flex-shrink-0 mt-0.5"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

                  {/* Meta grid */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-surface-2 rounded-lg p-3">
                      <p className="text-xs text-text-muted mb-1.5 flex items-center gap-1.5"><User size={11} /> Assignee</p>
                      {task.assignee_name ? (
                        <div className="flex items-center gap-2">
                          <Avatar name={task.assignee_name} size="sm" />
                          <span className="text-sm text-text-primary font-medium">{task.assignee_name}</span>
                        </div>
                      ) : (
                        <span className="text-sm text-text-muted">Unassigned</span>
                      )}
                    </div>
                    <div className="bg-surface-2 rounded-lg p-3">
                      <p className="text-xs text-text-muted mb-1.5 flex items-center gap-1.5"><User size={11} /> Reporter</p>
                      {task.reporter_name ? (
                        <div className="flex items-center gap-2">
                          <Avatar name={task.reporter_name} size="sm" />
                          <span className="text-sm text-text-primary font-medium">{task.reporter_name}</span>
                        </div>
                      ) : <span className="text-sm text-text-muted">—</span>}
                    </div>
                    {task.due_date && (
                      <div className="bg-surface-2 rounded-lg p-3">
                        <p className="text-xs text-text-muted mb-1.5 flex items-center gap-1.5"><Calendar size={11} /> Due Date</p>
                        <span className="text-sm text-text-primary font-medium">
                          {new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                      </div>
                    )}
                    {(task.estimated_hours || task.story_points) && (
                      <div className="bg-surface-2 rounded-lg p-3">
                        <p className="text-xs text-text-muted mb-1.5 flex items-center gap-1.5"><Clock size={11} /> Estimate</p>
                        <span className="text-sm text-text-primary font-medium">
                          {task.estimated_hours ? `${task.estimated_hours}h` : ''}
                          {task.story_points ? ` · ${task.story_points} pts` : ''}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Description */}
                  {task.description && (
                    <div>
                      <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">Description</h3>
                      <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-wrap bg-surface-2 rounded-lg p-3">
                        {task.description}
                      </p>
                    </div>
                  )}

                  {/* People on Project */}
                  {projectMembers.length > 0 && (
                    <div>
                      <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3 flex items-center gap-1.5">
                        <Users size={11} /> Project Members
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {projectMembers.map((m) => {
                          const name = `${m.first_name} ${m.last_name}`.trim();
                          const isAssignee = task.assignee_id === m.user_id;
                          return (
                            <div
                              key={m.user_id || m.id}
                              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm transition-colors ${
                                isAssignee
                                  ? 'bg-accent/10 border-accent/30 text-accent'
                                  : 'bg-surface-2 border-border text-text-secondary'
                              }`}
                            >
                              <Avatar name={name} size="sm" />
                              <div>
                                <p className="text-xs font-medium leading-tight">{name}</p>
                                <p className="text-[10px] text-text-muted leading-tight">{m.role_on_project || m.role}</p>
                              </div>
                              {isAssignee && <span className="text-[10px] font-semibold">Assigned</span>}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Time Progress */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider flex items-center gap-1.5">
                        <Clock size={11} /> Time Tracking
                      </h3>
                      <button
                        onClick={() => setShowLogTime((v) => !v)}
                        className="flex items-center gap-1 text-xs text-accent hover:text-accent-hover font-medium transition-colors"
                      >
                        <Plus size={11} /> Log Time
                      </button>
                    </div>

                    <div className="bg-surface-2 rounded-lg p-3 space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-text-muted">Logged</span>
                        <span className="font-mono font-semibold text-text-primary">
                          {loggedHours.toFixed(1)}h {estimatedHours > 0 ? `/ ${estimatedHours}h` : ''}
                        </span>
                      </div>
                      {estimatedHours > 0 && (
                        <ProgressBar
                          value={progressPct}
                          max={100}
                          height="h-2"
                          color={progressPct >= 100 ? 'danger' : progressPct >= 80 ? 'warning' : 'success'}
                        />
                      )}
                      {timeLogs.length === 0 ? (
                        <p className="text-xs text-text-muted text-center py-2">No time logged yet</p>
                      ) : (
                        <div className="mt-1">
                          {timeLogs.map((log) => <TimeLogItem key={log.id} log={log} />)}
                        </div>
                      )}
                    </div>

                    <AnimatePresence>
                      {showLogTime && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mt-3 overflow-hidden"
                        >
                          <LogTimeForm taskId={taskId} onSuccess={() => setShowLogTime(false)} />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Section tabs: Comments / Activity */}
                  <div>
                    <div className="flex border-b border-border mb-4">
                      {[
                        { id: 'comments', label: `Comments (${comments.length})`, icon: MessageSquare },
                        { id: 'activity', label: `Activity (${activity.length})`, icon: Activity },
                      ].map(({ id, label, icon: Icon }) => (
                        <button
                          key={id}
                          onClick={() => setActiveSection(id)}
                          className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                            activeSection === id
                              ? 'border-accent text-accent'
                              : 'border-transparent text-text-muted hover:text-text-primary'
                          }`}
                        >
                          <Icon size={13} /> {label}
                        </button>
                      ))}
                    </div>

                    {activeSection === 'comments' && (
                      <div className="space-y-4">
                        {comments.length === 0 ? (
                          <div className="text-center py-6">
                            <MessageSquare size={24} className="text-text-muted mx-auto mb-2" />
                            <p className="text-sm text-text-muted">No comments yet. Be the first to comment.</p>
                          </div>
                        ) : (
                          comments.map((c) => (
                            <CommentItem
                              key={c.id}
                              comment={c}
                              taskId={taskId}
                              currentUserId={user?.id}
                            />
                          ))
                        )}

                        {/* Add Comment */}
                        <div className="flex gap-3 pt-2">
                          <Avatar name={`${user?.firstName || ''} ${user?.lastName || ''}`} />
                          <div className="flex-1">
                            <textarea
                              ref={commentRef}
                              value={commentBody}
                              onChange={(e) => setCommentBody(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && commentBody.trim()) {
                                  addCommentMutation.mutate();
                                }
                              }}
                              placeholder="Add a comment... (Ctrl+Enter to submit)"
                              rows={3}
                              className="w-full bg-surface-2 border border-border rounded-lg px-3 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors resize-none"
                            />
                            <div className="flex justify-end mt-2">
                              <button
                                onClick={() => commentBody.trim() && addCommentMutation.mutate()}
                                disabled={!commentBody.trim() || addCommentMutation.isPending}
                                className="flex items-center gap-1.5 text-sm bg-accent hover:bg-accent-hover disabled:opacity-50 text-white font-medium rounded-lg px-4 py-2 transition-colors"
                              >
                                <Send size={13} /> {addCommentMutation.isPending ? 'Posting...' : 'Comment'}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {activeSection === 'activity' && (
                      <div className="space-y-2">
                        {activity.length === 0 ? (
                          <p className="text-sm text-text-muted text-center py-6">No activity recorded</p>
                        ) : (
                          activity.map((item) => {
                            const who = `${item.first_name || ''} ${item.last_name || ''}`.trim() || 'System';
                            const actionLabel = item.action?.replace('_', ' ').toLowerCase();
                            return (
                              <div key={item.id} className="flex items-start gap-2.5 text-sm">
                                <div className="w-1.5 h-1.5 rounded-full bg-border mt-2 flex-shrink-0" />
                                <div>
                                  <span className="text-text-primary font-medium">{who}</span>
                                  <span className="text-text-muted"> {actionLabel}</span>
                                  {item.new_value && typeof item.new_value === 'object' && (
                                    <span className="text-text-muted">
                                      {' '}→ {Object.entries(item.new_value).map(([k, v]) => `${k}: ${v}`).join(', ')}
                                    </span>
                                  )}
                                  <p className="text-xs text-text-muted mt-0.5">
                                    {new Date(item.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                  </p>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
