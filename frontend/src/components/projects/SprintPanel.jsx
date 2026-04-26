import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Play, CheckSquare, Plus, Target, Calendar } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Badge from '../ui/Badge';
import ProgressBar from '../ui/ProgressBar';
import SprintBurndownChart from '../ui/SprintBurndownChart';
import {
  getSprints, startSprint, completeSprint,
  createSprint, getSprintBurndown,
} from '../../api/projects.api';
import { getTasks } from '../../api/tasks.api';
import useUiStore from '../../store/uiStore';
import useAuthStore from '../../store/authStore';

const STATUS_BADGE = {
  PLANNED: 'default',
  ACTIVE: 'success',
  COMPLETED: 'accent',
};

export default function SprintPanel({ projectId }) {
  const { user } = useAuthStore();
  const { addToast } = useUiStore();
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    name: '', goal: '', startDate: '', endDate: '', velocityPlanned: '',
  });

  const canManage = ['PARTNER', 'PROJECT_MANAGER'].includes(user?.role);

  const { data: sprintsData, refetch } = useQuery({
    queryKey: ['sprints', projectId],
    queryFn: () => getSprints(projectId),
    enabled: !!projectId,
  });

  const sprints = sprintsData?.data || [];
  const activeSprint = sprints.find((s) => s.status === 'ACTIVE');
  const plannedSprints = sprints.filter((s) => s.status === 'PLANNED');
  const completedSprints = sprints.filter((s) => s.status === 'COMPLETED');

  const { data: burndownData } = useQuery({
    queryKey: ['burndown', activeSprint?.id],
    queryFn: () => getSprintBurndown(projectId, activeSprint.id),
    enabled: !!activeSprint?.id,
  });

  const { data: tasksData } = useQuery({
    queryKey: ['tasks', { project_id: projectId, sprint_id: activeSprint?.id }],
    queryFn: () => getTasks({ project_id: projectId, sprint_id: activeSprint?.id }),
    enabled: !!activeSprint?.id,
  });

  const startMutation = useMutation({
    mutationFn: (sprintId) => startSprint(projectId, sprintId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['sprints'] }); addToast('success', 'Sprint started'); },
    onError: (e) => addToast('error', e?.response?.data?.error?.message || 'Failed to start sprint'),
  });

  const completeMutation = useMutation({
    mutationFn: (sprintId) => completeSprint(projectId, sprintId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['sprints', 'tasks'] }); addToast('success', 'Sprint completed'); },
    onError: () => addToast('error', 'Failed to complete sprint'),
  });

  const createMutation = useMutation({
    mutationFn: () => createSprint(projectId, {
      name: form.name,
      goal: form.goal,
      startDate: form.startDate,
      endDate: form.endDate,
      velocityPlanned: form.velocityPlanned ? parseInt(form.velocityPlanned) : 0,
    }),
    onSuccess: () => {
      setShowCreate(false);
      setForm({ name: '', goal: '', startDate: '', endDate: '', velocityPlanned: '' });
      refetch();
      addToast('success', 'Sprint created');
    },
    onError: () => addToast('error', 'Failed to create sprint'),
  });

  const tasks = tasksData?.data || [];
  const doneTasks = tasks.filter((t) => t.status === 'DONE').length;
  const totalTasks = tasks.length;
  const burndown = burndownData?.data || [];

  return (
    <div className="flex flex-col gap-5">
      {/* Active Sprint */}
      {activeSprint ? (
        <Card
          header={
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge variant="success">ACTIVE</Badge>
                <h3 className="font-semibold text-text-primary">{activeSprint.name}</h3>
              </div>
              {canManage && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => completeMutation.mutate(activeSprint.id)}
                  loading={completeMutation.isPending}
                >
                  <CheckSquare size={14} /> Complete Sprint
                </Button>
              )}
            </div>
          }
        >
          {activeSprint.goal && (
            <div className="flex items-start gap-2 mb-4 text-sm text-text-secondary">
              <Target size={14} className="mt-0.5 flex-shrink-0 text-accent" />
              <span>{activeSprint.goal}</span>
            </div>
          )}
          <div className="flex items-center gap-4 text-xs text-text-muted mb-4">
            <span className="flex items-center gap-1">
              <Calendar size={12} />
              {activeSprint.start_date} → {activeSprint.end_date}
            </span>
            <span>{activeSprint.velocity_planned} pts planned</span>
          </div>
          <div className="mb-4">
            <div className="flex justify-between text-xs text-text-muted mb-1.5">
              <span>Tasks Done</span>
              <span>{doneTasks}/{totalTasks}</span>
            </div>
            <ProgressBar value={totalTasks ? (doneTasks / totalTasks) * 100 : 0} />
          </div>
          {burndown.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-medium text-text-secondary mb-2">Burndown Chart</p>
              <SprintBurndownChart data={burndown} />
            </div>
          )}
        </Card>
      ) : (
        <div className="bg-surface border border-border rounded-xl p-6 text-center text-text-muted text-sm">
          No active sprint. Start a planned sprint below.
        </div>
      )}

      {/* Planned Sprints */}
      {plannedSprints.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-text-secondary mb-3">Planned</h4>
          <div className="flex flex-col gap-2">
            {plannedSprints.map((sprint) => (
              <div key={sprint.id} className="flex items-center justify-between bg-surface border border-border rounded-lg px-4 py-3">
                <div>
                  <span className="font-medium text-text-primary text-sm">{sprint.name}</span>
                  {sprint.goal && (
                    <p className="text-xs text-text-muted mt-0.5">{sprint.goal}</p>
                  )}
                </div>
                {canManage && !activeSprint && (
                  <Button
                    size="sm"
                    onClick={() => startMutation.mutate(sprint.id)}
                    loading={startMutation.isPending}
                  >
                    <Play size={13} /> Start
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Sprint */}
      {canManage && (
        <div>
          {showCreate ? (
            <Card>
              <div className="flex flex-col gap-3">
                <h4 className="font-medium text-text-primary">New Sprint</h4>
                <Input
                  label="Sprint Name"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Sprint 3 — Feature X"
                />
                <Input
                  label="Goal"
                  value={form.goal}
                  onChange={(e) => setForm((p) => ({ ...p, goal: e.target.value }))}
                  placeholder="What do you want to achieve?"
                />
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Start Date"
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                  />
                  <Input
                    label="End Date"
                    type="date"
                    value={form.endDate}
                    onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
                  />
                </div>
                <Input
                  label="Velocity Target (story points)"
                  type="number"
                  value={form.velocityPlanned}
                  onChange={(e) => setForm((p) => ({ ...p, velocityPlanned: e.target.value }))}
                  placeholder="e.g. 40"
                />
                <div className="flex gap-2">
                  <Button onClick={() => createMutation.mutate()} loading={createMutation.isPending} disabled={!form.name}>
                    Create Sprint
                  </Button>
                  <Button variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
                </div>
              </div>
            </Card>
          ) : (
            <Button variant="secondary" onClick={() => setShowCreate(true)}>
              <Plus size={14} /> New Sprint
            </Button>
          )}
        </div>
      )}

      {/* Sprint History */}
      {completedSprints.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-text-secondary mb-3">History</h4>
          <div className="flex flex-col gap-2">
            {completedSprints.map((sprint) => (
              <div key={sprint.id} className="flex items-center justify-between bg-surface border border-border rounded-lg px-4 py-3 text-sm">
                <span className="text-text-secondary">{sprint.name}</span>
                <div className="flex items-center gap-3 text-xs text-text-muted">
                  <span>Planned: <span className="font-mono text-text-secondary">{sprint.velocity_planned}</span></span>
                  <span>Achieved: <span className="font-mono text-accent">{sprint.velocity_achieved}</span></span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
