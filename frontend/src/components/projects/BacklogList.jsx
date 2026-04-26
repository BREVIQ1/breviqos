import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import Avatar from '../ui/Avatar';
import Badge from '../ui/Badge';
import { updateTask } from '../../api/tasks.api';
import useUiStore from '../../store/uiStore';

const PRIORITY_COLORS = {
  CRITICAL: 'bg-danger', HIGH: 'bg-warning', MEDIUM: 'bg-info', LOW: 'bg-success',
};
const TYPE_VARIANTS = {
  STORY: 'accent', BUG: 'danger', TASK: 'default', SPIKE: 'warning',
};

export default function BacklogList({ tasks = [], sprints = [], projectId, onRefetch }) {
  const { addToast } = useUiStore();
  const qc = useQueryClient();
  const [movingId, setMovingId] = useState(null);

  const moveMutation = useMutation({
    mutationFn: ({ taskId, sprintId }) => updateTask(taskId, { sprintId }),
    onSuccess: () => {
      setMovingId(null);
      qc.invalidateQueries({ queryKey: ['tasks'] });
      onRefetch?.();
      addToast('success', 'Task added to sprint');
    },
    onError: () => addToast('error', 'Failed to move task'),
  });

  const activeSprints = sprints.filter((s) => s.status === 'ACTIVE' || s.status === 'PLANNED');

  if (tasks.length === 0) {
    return (
      <div className="text-center py-12 text-text-muted text-sm">
        Backlog is empty — all tasks are in sprints.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      {tasks.map((task) => {
        const assigneeName = task.assignee
          ? `${task.assignee.first_name} ${task.assignee.last_name}`
          : null;
        return (
          <div
            key={task.id}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-surface-2 transition-colors group"
          >
            <span
              className={`w-2 h-2 rounded-full flex-shrink-0 ${PRIORITY_COLORS[task.priority] || 'bg-text-muted'}`}
            />
            <Badge variant={TYPE_VARIANTS[task.type] || 'default'} size="sm">
              {task.type}
            </Badge>
            <span className="flex-1 text-sm text-text-primary truncate">{task.title}</span>
            {task.story_points && (
              <span className="font-mono text-xs text-text-muted">{task.story_points}pt</span>
            )}
            {assigneeName && (
              <Avatar name={assigneeName} src={task.assignee?.avatar_url} size="sm" />
            )}

            {activeSprints.length > 0 && (
              <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                {movingId === task.id ? (
                  <select
                    autoFocus
                    className="text-xs bg-surface-2 border border-border-2 rounded px-2 py-1 text-text-primary focus:outline-none"
                    defaultValue=""
                    onBlur={() => setMovingId(null)}
                    onChange={(e) => {
                      if (e.target.value) {
                        moveMutation.mutate({ taskId: task.id, sprintId: e.target.value });
                      }
                    }}
                  >
                    <option value="">Select sprint...</option>
                    {activeSprints.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                ) : (
                  <button
                    onClick={() => setMovingId(task.id)}
                    className="flex items-center gap-1 text-xs text-accent hover:text-accent-hover transition-colors"
                    title="Add to sprint"
                  >
                    <ArrowRight size={13} /> Sprint
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
