import React, { useMemo } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import TaskCard from './TaskCard';
import { SkeletonRect } from '../ui/Skeleton';

const COLUMNS = [
  { id: 'BACKLOG', label: 'Backlog', colorClass: 'bg-text-muted' },
  { id: 'TODO', label: 'To Do', colorClass: 'bg-text-secondary' },
  { id: 'IN_PROGRESS', label: 'In Progress', colorClass: 'bg-info' },
  { id: 'IN_REVIEW', label: 'In Review', colorClass: 'bg-warning' },
  { id: 'DONE', label: 'Done', colorClass: 'bg-success' },
  { id: 'BLOCKED', label: 'Blocked', colorClass: 'bg-danger' },
];

const columnTextColor = {
  BACKLOG: 'text-text-muted',
  TODO: 'text-text-secondary',
  IN_PROGRESS: 'text-info',
  IN_REVIEW: 'text-warning',
  DONE: 'text-success',
  BLOCKED: 'text-danger',
};

function ColumnSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      {[1, 2, 3].map((i) => (
        <SkeletonRect key={i} className="h-24 w-full" />
      ))}
    </div>
  );
}

export default function KanbanBoard({
  tasks = [],
  projectId,
  onStatusChange,
  onTaskClick,
  loading = false,
}) {
  // Group tasks by status
  const columnTaskMap = useMemo(() => {
    const map = {};
    COLUMNS.forEach((col) => { map[col.id] = []; });
    tasks.forEach((task) => {
      const status = task.status || 'BACKLOG';
      if (map[status]) {
        map[status].push(task);
      } else {
        map['BACKLOG'].push(task);
      }
    });
    return map;
  }, [tasks]);

  const handleDragEnd = (result) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }
    const newStatus = destination.droppableId;
    onStatusChange?.(draggableId, newStatus);
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="flex gap-4 overflow-x-auto pb-4 min-h-[500px]">
        {COLUMNS.map((col) => {
          const colTasks = columnTaskMap[col.id] || [];
          return (
            <div
              key={col.id}
              className="flex flex-col flex-shrink-0 w-64 bg-surface rounded-xl border border-border"
            >
              {/* Column header */}
              <div className="flex items-center justify-between px-3 py-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${col.colorClass}`} />
                  <span className={`text-xs font-semibold uppercase tracking-wider ${columnTextColor[col.id]}`}>
                    {col.label}
                  </span>
                </div>
                <span className="text-xs font-mono text-text-muted bg-surface-2 border border-border rounded-full px-2 py-0.5">
                  {colTasks.length}
                </span>
              </div>

              {/* Droppable area */}
              <Droppable droppableId={col.id}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`flex-1 p-2 flex flex-col gap-2 overflow-y-auto transition-colors min-h-[100px] ${
                      snapshot.isDraggingOver ? 'bg-surface-2/50' : ''
                    }`}
                  >
                    {loading ? (
                      <ColumnSkeleton />
                    ) : (
                      colTasks.map((task, index) => (
                        <Draggable
                          key={task.id}
                          draggableId={String(task.id)}
                          index={index}
                        >
                          {(dragProvided, dragSnapshot) => (
                            <div
                              ref={dragProvided.innerRef}
                              {...dragProvided.draggableProps}
                              {...dragProvided.dragHandleProps}
                              style={{
                                ...dragProvided.draggableProps.style,
                                opacity: dragSnapshot.isDragging ? 0.9 : 1,
                              }}
                              className={dragSnapshot.isDragging ? 'rotate-1 shadow-2xl' : ''}
                            >
                              <TaskCard task={task} onClick={onTaskClick} />
                            </div>
                          )}
                        </Draggable>
                      ))
                    )}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          );
        })}
      </div>
    </DragDropContext>
  );
}
