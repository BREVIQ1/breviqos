import React from 'react';
import { MessageSquare, Lock, Calendar } from 'lucide-react';
import Badge from '../ui/Badge';
import Avatar from '../ui/Avatar';
import Tooltip from '../ui/Tooltip';

const priorityDotColor = {
  CRITICAL: 'bg-danger',
  HIGH: 'bg-warning',
  MEDIUM: 'bg-info',
  LOW: 'bg-success',
};

const typeBadgeVariant = {
  BUG: 'danger',
  FEATURE: 'accent',
  TASK: 'default',
  STORY: 'info',
  EPIC: 'warning',
  CHORE: 'default',
};

function isOverdue(dateStr) {
  if (!dateStr) return false;
  return new Date(dateStr) < new Date();
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function TaskCard({ task, onClick }) {
  const overdue = isOverdue(task.dueDate);
  const isBlocked = task.status === 'BLOCKED';

  return (
    <div
      onClick={() => onClick?.(task)}
      className="group bg-surface-2 border border-border hover:border-border-2 rounded-lg p-3 cursor-pointer transition-all hover:shadow-lg hover:shadow-black/20 select-none"
    >
      {/* Top row: priority dot + story points */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <Tooltip content={task.priority}>
            <span
              className={`w-2 h-2 rounded-full flex-shrink-0 mt-0.5 ${
                priorityDotColor[task.priority] || 'bg-text-muted'
              }`}
            />
          </Tooltip>
          {isBlocked && (
            <Tooltip content="Blocked">
              <Lock size={12} className="text-danger flex-shrink-0" />
            </Tooltip>
          )}
        </div>
        {task.storyPoints != null && (
          <span className="font-mono text-xs text-text-muted bg-surface border border-border rounded px-1.5 py-0.5 flex-shrink-0">
            {task.storyPoints}
          </span>
        )}
      </div>

      {/* Title */}
      <p className="text-sm text-text-primary font-medium leading-snug line-clamp-2 mb-2">
        {task.title}
      </p>

      {/* Type badge */}
      {task.type && (
        <div className="mb-2">
          <Badge variant={typeBadgeVariant[task.type] || 'default'} className="text-[10px]">
            {task.type}
          </Badge>
        </div>
      )}

      {/* Footer: assignee + due date + comment count */}
      <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-border">
        <div className="flex items-center gap-1.5">
          {task.assignee && (
            <Tooltip content={task.assignee.name || task.assignee.firstName}>
              <Avatar
                src={task.assignee.avatarUrl}
                name={task.assignee.name || `${task.assignee.firstName} ${task.assignee.lastName}`}
                size="sm"
              />
            </Tooltip>
          )}
        </div>

        <div className="flex items-center gap-2">
          {task.dueDate && (
            <span
              className={`flex items-center gap-1 text-[11px] font-medium ${
                overdue ? 'text-danger' : 'text-text-muted'
              }`}
            >
              <Calendar size={11} />
              {formatDate(task.dueDate)}
            </span>
          )}
          {task.commentCount > 0 && (
            <span className="flex items-center gap-1 text-[11px] text-text-muted">
              <MessageSquare size={11} />
              {task.commentCount}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
