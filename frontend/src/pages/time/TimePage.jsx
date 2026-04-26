import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Play, Square, Clock, Plus, Trash2 } from 'lucide-react';
import { getTasks, addTimeLog, deleteTimeLog } from '../../api/tasks.api';
import useAuthStore from '../../store/authStore';
import { useTimer } from '../../hooks/useTimer';
import useUiStore from '../../store/uiStore';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import client from '../../api/client';

function formatDuration(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function formatHours(hours) {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${h}h ${m}m`;
}

function TimerWidget() {
  const { start, stop, elapsed, isRunning, activeTimer } = useTimer();
  const queryClient = useQueryClient();
  const { addToast } = useUiStore();
  const [selectedTaskId, setSelectedTaskId] = useState('');

  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks', { assignedToMe: true }],
    queryFn: () => getTasks({ assignedToMe: true }),
    select: (res) => {
      const d = res.data;
      return (d?.tasks || d || []).filter((t) => t.status !== 'DONE');
    },
  });

  const logTimeMutation = useMutation({
    mutationFn: ({ taskId, hours, description }) =>
      addTimeLog(taskId, { hours, description, date: new Date().toISOString().split('T')[0] }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['time-logs'] });
      addToast('success', 'Time logged successfully');
    },
    onError: () => addToast('danger', 'Failed to log time'),
  });

  const handleStart = () => {
    const task = tasks.find((t) => t.id === selectedTaskId);
    if (!task) {
      addToast('warning', 'Please select a task first');
      return;
    }
    start(task);
  };

  const handleStop = async () => {
    const hours = stop();
    if (activeTimer && hours > 0) {
      logTimeMutation.mutate({
        taskId: activeTimer.taskId,
        hours: Math.round(hours * 100) / 100,
        description: `Timer session`,
      });
    }
  };

  return (
    <div className="bg-surface border border-border rounded-xl p-6">
      <h2 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
        <Clock size={16} className="text-accent" />
        Timer
      </h2>

      {!isRunning ? (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">
              Select Task
            </label>
            <select
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors"
            >
              <option value="">Choose a task...</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} {t.project?.name ? `(${t.project.name})` : ''}
                </option>
              ))}
            </select>
          </div>
          <Button
            icon={Play}
            onClick={handleStart}
            className="w-full justify-center"
          >
            Start Timer
          </Button>
        </div>
      ) : (
        <div className="text-center space-y-4">
          <div>
            <p className="text-xs text-text-muted mb-1">Tracking time for</p>
            <p className="font-semibold text-text-primary">{activeTimer?.taskTitle}</p>
          </div>
          <div className="font-mono text-4xl font-bold text-accent tabular-nums">
            {formatDuration(elapsed)}
          </div>
          <Button
            icon={Square}
            variant="danger"
            onClick={handleStop}
            loading={logTimeMutation.isPending}
            className="w-full justify-center"
          >
            Stop & Log
          </Button>
        </div>
      )}
    </div>
  );
}

function ManualLogModal({ open, onClose, tasks }) {
  const queryClient = useQueryClient();
  const { addToast } = useUiStore();
  const [form, setForm] = useState({
    taskId: '',
    hours: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
  });

  const { mutate, isPending } = useMutation({
    mutationFn: ({ taskId, ...data }) => addTimeLog(taskId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['time-logs'] });
      addToast('success', 'Time logged');
      onClose();
      setForm({ taskId: '', hours: '', description: '', date: new Date().toISOString().split('T')[0] });
    },
    onError: () => addToast('danger', 'Failed to log time'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    mutate({ ...form, hours: Number(form.hours) });
  };

  return (
    <Modal open={open} onClose={onClose} title="Log Time">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Task *</label>
          <select
            required
            value={form.taskId}
            onChange={(e) => setForm({ ...form, taskId: e.target.value })}
            className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors"
          >
            <option value="">Select task...</option>
            {tasks.map((t) => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Hours *</label>
            <input
              required
              type="number"
              min="0.1"
              step="0.25"
              value={form.hours}
              onChange={(e) => setForm({ ...form, hours: e.target.value })}
              placeholder="e.g., 1.5"
              className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Date *</label>
            <input
              required
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Description</label>
          <input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="What did you work on?"
            className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
          />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} type="button">Cancel</Button>
          <Button type="submit" loading={isPending}>Log Time</Button>
        </div>
      </form>
    </Modal>
  );
}

export default function TimePage() {
  const [showManual, setShowManual] = useState(false);
  const { user } = useAuthStore();
  const { addToast } = useUiStore();
  const queryClient = useQueryClient();

  const { data: allTasks = [] } = useQuery({
    queryKey: ['tasks', { assignedToMe: true }],
    queryFn: () => getTasks({ assignedToMe: true }),
    select: (res) => {
      const d = res.data?.data;
      return d?.tasks || [];
    },
  });

  const { data: allLogs = [], isLoading } = useQuery({
    queryKey: ['time-logs', user?.id],
    queryFn: () => client.get(`/users/${user.id}/time-logs`, { params: { limit: 100 } }),
    enabled: !!user?.id,
    select: (res) => {
      const logs = res.data?.data?.timeLogs || [];
      return logs.sort((a, b) => new Date(b.date) - new Date(a.date));
    },
  });

  const deleteLogMutation = useMutation({
    mutationFn: deleteTimeLog,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['time-logs'] });
      addToast('success', 'Time log deleted');
    },
    onError: () => addToast('danger', 'Failed to delete time log'),
  });

  const today = new Date().toISOString().split('T')[0];
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const totalHoursToday = allLogs
    .filter((l) => l.date === today)
    .reduce((sum, l) => sum + parseFloat(l.hours || 0), 0);

  const totalHoursWeek = allLogs
    .filter((l) => l.date >= weekAgo)
    .reduce((sum, l) => sum + parseFloat(l.hours || 0), 0);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl text-text-primary">Time Tracking</h1>
          <p className="text-text-muted text-sm mt-0.5">Log and manage your time</p>
        </div>
        <Button icon={Plus} onClick={() => setShowManual(true)}>
          Log Time
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Timer */}
        <TimerWidget />

        {/* Stats */}
        <div className="lg:col-span-2 grid grid-cols-2 gap-4 content-start">
          <div className="bg-surface border border-border rounded-xl p-5">
            <p className="text-sm text-text-muted mb-1">Today</p>
            <p className="text-2xl font-display font-bold text-text-primary">
              {formatHours(totalHoursToday)}
            </p>
          </div>
          <div className="bg-surface border border-border rounded-xl p-5">
            <p className="text-sm text-text-muted mb-1">This Week</p>
            <p className="text-2xl font-display font-bold text-text-primary">
              {formatHours(totalHoursWeek)}
            </p>
          </div>
        </div>
      </div>

      {/* Time Log Table */}
      <div className="bg-surface border border-border rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="font-semibold text-text-primary">Recent Time Logs</h2>
        </div>
        {isLoading ? (
          <PageLoader />
        ) : allLogs.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="No time logs"
            description="Start tracking time or log time manually."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left px-5 py-3 text-xs font-medium text-text-muted">Date</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-text-muted">Task</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-text-muted">Description</th>
                  <th className="text-right px-5 py-3 text-xs font-medium text-text-muted">Hours</th>
                  <th className="text-right px-5 py-3 text-xs font-medium text-text-muted"></th>
                </tr>
              </thead>
              <tbody>
                {allLogs.map((log) => (
                  <tr key={log.id} className="border-b border-border/50 hover:bg-surface-2/50 transition-colors">
                    <td className="px-5 py-3 text-sm text-text-muted">
                      {log.date ? new Date(log.date).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-5 py-3 text-sm text-text-primary">{log.task_title || '—'}</td>
                    <td className="px-5 py-3 text-sm text-text-muted">{log.description || '—'}</td>
                    <td className="px-5 py-3 text-sm text-text-primary text-right font-mono">
                      {formatHours(log.hours || 0)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => deleteLogMutation.mutate(log.id)}
                        className="text-text-muted hover:text-danger transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ManualLogModal
        open={showManual}
        onClose={() => setShowManual(false)}
        tasks={allTasks}
      />
    </div>
  );
}
