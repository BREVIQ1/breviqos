import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Target, ChevronDown, ChevronRight, Trash2, Edit2 } from 'lucide-react';
import {
  getGoals,
  createGoal,
  updateGoal,
  deleteGoal,
  getKeyResults,
  createKeyResult,
  updateKeyResult,
} from '../../api/goals.api';
import useAuthStore from '../../store/authStore';
import useUiStore from '../../store/uiStore';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import ProgressBar from '../../components/ui/ProgressBar';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/LoadingSpinner';

const STATUS_VARIANTS = {
  ON_TRACK: 'success',
  AT_RISK: 'warning',
  OFF_TRACK: 'danger',
  ACHIEVED: 'default',
  DROPPED: 'default',
  DRAFT: 'default',
};

function KeyResultItem({ kr, goalId, canEdit, onUpdate }) {
  const currentVal = kr.current_value ?? kr.currentValue ?? 0;
  const targetVal = kr.target_value ?? kr.targetValue ?? 0;
  const progress = targetVal > 0 ? (currentVal / targetVal) * 100 : 0;
  const [editing, setEditing] = useState(false);
  const [inputVal, setInputVal] = useState(String(currentVal));

  return (
    <div className="flex items-start gap-3 py-2">
      <div className="w-4 h-4 rounded border border-border mt-0.5 flex-shrink-0 flex items-center justify-center">
        {progress >= 100 && <div className="w-2 h-2 rounded-full bg-success" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-text-primary">{kr.title}</p>
        <div className="flex items-center gap-3 mt-1.5">
          <ProgressBar value={Math.min(progress, 100)} max={100} height="h-1" color={progress >= 70 ? 'success' : progress >= 40 ? 'warning' : 'danger'} />
          <span className="text-xs text-text-muted flex-shrink-0">
            {targetVal > 0
              ? `${currentVal} / ${targetVal} ${kr.unit || ''}`
              : `${Math.round(progress)}%`}
          </span>
        </div>
      </div>
      {canEdit && (
        editing ? (
          <form
            className="flex items-center gap-1 flex-shrink-0"
            onSubmit={(e) => {
              e.preventDefault();
              if (!isNaN(Number(inputVal))) {
                onUpdate(kr.id, { currentValue: Number(inputVal) });
                setEditing(false);
              }
            }}
          >
            <input
              autoFocus
              type="number"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              className="w-20 bg-surface-2 border border-accent rounded px-2 py-0.5 text-xs text-text-primary focus:outline-none"
            />
            <button type="submit" className="text-xs text-success hover:text-success/80 transition-colors">✓</button>
            <button type="button" onClick={() => setEditing(false)} className="text-xs text-text-muted hover:text-text-primary transition-colors">✕</button>
          </form>
        ) : (
          <button
            onClick={() => { setInputVal(String(currentVal)); setEditing(true); }}
            className="text-xs text-accent hover:text-accent-hover transition-colors flex-shrink-0"
          >
            Update
          </button>
        )
      )}
    </div>
  );
}

function GoalCard({ goal, canEdit, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const [showAddKr, setShowAddKr] = useState(false);
  const [krForm, setKrForm] = useState({ title: '', target: '' });
  const queryClient = useQueryClient();
  const { addToast } = useUiStore();

  const { data: keyResults = [] } = useQuery({
    queryKey: ['key-results', goal.id],
    queryFn: () => getKeyResults(goal.id),
    enabled: expanded,
    select: (res) => {
      const d = res.data?.data;
      return d?.keyResults || [];
    },
  });

  const updateKrMutation = useMutation({
    mutationFn: ({ krId, data }) => updateKeyResult(goal.id, krId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['key-results', goal.id] }),
    onError: () => addToast('danger', 'Failed to update key result'),
  });

  const krs = goal.key_results || [];
  const progress = krs.length > 0
    ? krs.reduce((sum, kr) => {
        const target = parseFloat(kr.target_value) || 1;
        return sum + Math.min((parseFloat(kr.current_value) / target) * 100, 100);
      }, 0) / krs.length
    : 0;

  return (
    <div className="bg-surface border border-border rounded-xl overflow-hidden">
      <div className="p-5">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-text-primary">{goal.title}</h3>
              {goal.status && (
                <Badge variant={STATUS_VARIANTS[goal.status] || 'default'}>
                  {goal.status.replace('_', ' ')}
                </Badge>
              )}
            </div>
            {goal.description && (
              <p className="text-sm text-text-muted">{goal.description}</p>
            )}
          </div>
          {canEdit && (
            <button
              onClick={() => onDelete(goal.id)}
              className="text-text-muted hover:text-danger transition-colors flex-shrink-0"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-text-muted">
            <span>Overall Progress</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <ProgressBar
            value={progress}
            max={100}
            height="h-2"
            color={progress >= 70 ? 'success' : progress >= 40 ? 'warning' : 'danger'}
          />
        </div>

        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-3 text-xs text-text-muted">
            {goal.due_date && (
              <span>Due: {new Date(goal.due_date).toLocaleDateString()}</span>
            )}
            {krs.length > 0 && (
              <span>{krs.length} key results</span>
            )}
          </div>
          <button
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-1 text-xs text-text-muted hover:text-text-primary transition-colors"
          >
            {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
            Key Results
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-border px-5 py-3 bg-surface-2/50">
          {keyResults.length === 0 ? (
            <p className="text-sm text-text-muted py-2">No key results yet.</p>
          ) : (
            <div className="divide-y divide-border/50">
              {keyResults.map((kr) => (
                <KeyResultItem
                  key={kr.id}
                  kr={kr}
                  goalId={goal.id}
                  canEdit={canEdit}
                  onUpdate={(krId, data) => updateKrMutation.mutate({ krId, data })}
                />
              ))}
            </div>
          )}
          {canEdit && (
            showAddKr ? (
              <form
                className="mt-2 space-y-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!krForm.title.trim() || !krForm.target) return;
                  createKeyResult(goal.id, { title: krForm.title.trim(), targetValue: Number(krForm.target), currentValue: 0 }).then(() => {
                    queryClient.invalidateQueries({ queryKey: ['key-results', goal.id] });
                    addToast('success', 'Key result added');
                    setKrForm({ title: '', target: '' });
                    setShowAddKr(false);
                  }).catch(() => addToast('danger', 'Failed to add key result'));
                }}
              >
                <input
                  autoFocus
                  required
                  value={krForm.title}
                  onChange={(e) => setKrForm({ ...krForm, title: e.target.value })}
                  placeholder="Key result title..."
                  className="w-full bg-surface-2 border border-border rounded px-3 py-1.5 text-xs text-text-primary focus:outline-none focus:border-accent"
                />
                <div className="flex items-center gap-2">
                  <input
                    required
                    type="number"
                    min="0"
                    value={krForm.target}
                    onChange={(e) => setKrForm({ ...krForm, target: e.target.value })}
                    placeholder="Target value..."
                    className="flex-1 bg-surface-2 border border-border rounded px-3 py-1.5 text-xs text-text-primary focus:outline-none focus:border-accent"
                  />
                  <button type="submit" className="text-xs bg-accent text-white rounded px-2 py-1.5 hover:bg-accent-hover transition-colors">Add</button>
                  <button type="button" onClick={() => { setShowAddKr(false); setKrForm({ title: '', target: '' }); }} className="text-xs text-text-muted hover:text-text-primary transition-colors">Cancel</button>
                </div>
              </form>
            ) : (
              <button
                onClick={() => setShowAddKr(true)}
                className="mt-2 text-xs text-accent hover:text-accent-hover flex items-center gap-1 transition-colors"
              >
                <Plus size={12} /> Add Key Result
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}

function CreateGoalModal({ open, onClose }) {
  const queryClient = useQueryClient();
  const { addToast } = useUiStore();
  const [form, setForm] = useState({ title: '', description: '', status: 'ON_TRACK', dueDate: '' });

  const { mutate, isPending } = useMutation({
    mutationFn: createGoal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      addToast('success', 'Goal created');
      onClose();
      setForm({ title: '', description: '', status: 'ON_TRACK', dueDate: '' });
    },
    onError: (err) => addToast('danger', err.response?.data?.message || 'Failed to create goal'),
  });

  return (
    <Modal open={open} onClose={onClose} title="New Goal">
      <form onSubmit={(e) => { e.preventDefault(); mutate(form); }} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Goal Title *</label>
          <input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g., Increase client satisfaction to 90%"
            className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Description</label>
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="What does success look like?"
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
              <option value="ON_TRACK">On Track</option>
              <option value="AT_RISK">At Risk</option>
              <option value="OFF_TRACK">Off Track</option>
              <option value="ACHIEVED">Achieved</option>
              <option value="DROPPED">Dropped</option>
            </select>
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
          <Button type="submit" loading={isPending}>Create Goal</Button>
        </div>
      </form>
    </Modal>
  );
}

export default function GoalsPage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const { addToast } = useUiStore();
  const [showCreate, setShowCreate] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const canEdit = ['PARTNER', 'PROJECT_MANAGER'].includes(user?.role);

  const { data, isLoading } = useQuery({
    queryKey: ['goals', { status: statusFilter }],
    queryFn: () => getGoals({ status: statusFilter || undefined }),
    select: (res) => {
      const d = res.data?.data;
      return d?.goals || [];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteGoal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      addToast('success', 'Goal deleted');
    },
    onError: () => addToast('danger', 'Failed to delete goal'),
  });

  const goals = data || [];

  const onTrack = goals.filter((g) => g.status === 'ON_TRACK').length;
  const atRisk = goals.filter((g) => g.status === 'AT_RISK' || g.status === 'OFF_TRACK').length;
  const completed = goals.filter((g) => g.status === 'ACHIEVED').length;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl text-text-primary">Goals & OKRs</h1>
          <p className="text-text-muted text-sm mt-0.5">{goals.length} total goals</p>
        </div>
        {canEdit && (
          <Button icon={Plus} onClick={() => setShowCreate(true)}>
            New Goal
          </Button>
        )}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-surface border border-border rounded-xl p-4 text-center">
          <p className="text-2xl font-display font-bold text-success">{onTrack}</p>
          <p className="text-xs text-text-muted mt-1">On Track</p>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4 text-center">
          <p className="text-2xl font-display font-bold text-warning">{atRisk}</p>
          <p className="text-xs text-text-muted mt-1">At Risk / Behind</p>
        </div>
        <div className="bg-surface border border-border rounded-xl p-4 text-center">
          <p className="text-2xl font-display font-bold text-text-muted">{completed}</p>
          <p className="text-xs text-text-muted mt-1">Completed</p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-2">
        {['', 'ON_TRACK', 'AT_RISK', 'OFF_TRACK', 'ACHIEVED', 'DROPPED'].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              statusFilter === s
                ? 'bg-accent/15 text-accent border border-accent/30'
                : 'bg-surface text-text-muted border border-border hover:text-text-primary'
            }`}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {isLoading ? (
        <PageLoader />
      ) : goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No goals yet"
          description="Define your objectives and key results to track team progress."
          action={canEdit && <Button icon={Plus} onClick={() => setShowCreate(true)}>New Goal</Button>}
        />
      ) : (
        <div className="space-y-4">
          {goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              canEdit={canEdit}
              onDelete={(id) => setConfirmDeleteId(id)}
            />
          ))}
        </div>
      )}

      <CreateGoalModal open={showCreate} onClose={() => setShowCreate(false)} />

      <Modal open={!!confirmDeleteId} onClose={() => setConfirmDeleteId(null)} title="Delete Goal">
        <p className="text-sm text-text-muted mb-4">Are you sure you want to delete this goal? This action cannot be undone.</p>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setConfirmDeleteId(null)}>Cancel</Button>
          <Button variant="danger" onClick={() => { deleteMutation.mutate(confirmDeleteId); setConfirmDeleteId(null); }}>Delete</Button>
        </div>
      </Modal>
    </div>
  );
}
