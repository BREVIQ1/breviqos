import client from './client';

export const getTasks = (params) =>
  client.get('/tasks', { params });

export const getTask = (id) =>
  client.get(`/tasks/${id}`);

export const createTask = (data) =>
  client.post('/tasks', data);

export const updateTask = (id, data) =>
  client.patch(`/tasks/${id}`, data);

export const deleteTask = (id) =>
  client.delete(`/tasks/${id}`);

export const updateTaskStatus = (id, status) =>
  client.patch(`/tasks/${id}/status`, { status });

export const assignTask = (id, assigneeId) =>
  client.patch(`/tasks/${id}/assign`, { assigneeId });

// Comments
export const getTaskComments = (id) =>
  client.get(`/tasks/${id}/comments`);

export const addTaskComment = (id, body, isInternal = false) =>
  client.post(`/tasks/${id}/comments`, { body, isInternal });

export const updateTaskComment = (id, commentId, body) =>
  client.patch(`/tasks/${id}/comments/${commentId}`, { body });

export const deleteTaskComment = (id, commentId) =>
  client.delete(`/tasks/${id}/comments/${commentId}`);

// Time logs
export const getTaskTimeLogs = (id) =>
  client.get(`/tasks/${id}/time-logs`);

export const addTimeLog = (taskId, data) =>
  client.post(`/tasks/${taskId}/time-logs`, data);

export const updateTimeLog = (logId, data) =>
  client.patch(`/time-logs/${logId}`, data);

export const deleteTimeLog = (logId) =>
  client.delete(`/time-logs/${logId}`);
