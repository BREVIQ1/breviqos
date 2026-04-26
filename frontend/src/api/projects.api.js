import client from './client';

// Projects
export const getProjects = (params) =>
  client.get('/projects', { params });

export const getProject = (id) =>
  client.get(`/projects/${id}`);

export const createProject = (data) =>
  client.post('/projects', data);

export const updateProject = (id, data) =>
  client.patch(`/projects/${id}`, data);

export const archiveProject = (id) =>
  client.delete(`/projects/${id}`);

export const getProjectMembers = (id) =>
  client.get(`/projects/${id}/members`);

export const addProjectMember = (id, data) =>
  client.post(`/projects/${id}/members`, data);

export const removeProjectMember = (id, userId) =>
  client.delete(`/projects/${id}/members/${userId}`);

export const getProjectStats = (id) =>
  client.get(`/projects/${id}/stats`);

export const getProjectTimeline = (id) =>
  client.get(`/projects/${id}/timeline`);

// Sprints
export const getSprints = (projectId) =>
  client.get(`/projects/${projectId}/sprints`);

export const getSprint = (projectId, id) =>
  client.get(`/projects/${projectId}/sprints/${id}`);

export const createSprint = (projectId, data) =>
  client.post(`/projects/${projectId}/sprints`, data);

export const updateSprint = (projectId, id, data) =>
  client.patch(`/projects/${projectId}/sprints/${id}`, data);

export const startSprint = (projectId, id) =>
  client.post(`/projects/${projectId}/sprints/${id}/start`);

export const completeSprint = (projectId, id) =>
  client.post(`/projects/${projectId}/sprints/${id}/complete`);

export const getSprintBurndown = (projectId, id) =>
  client.get(`/projects/${projectId}/sprints/${id}/burndown`);

// Epics
export const getEpics = (projectId) =>
  client.get(`/projects/${projectId}/epics`);

export const createEpic = (projectId, data) =>
  client.post(`/projects/${projectId}/epics`, data);

export const updateEpic = (projectId, id, data) =>
  client.patch(`/projects/${projectId}/epics/${id}`, data);

export const deleteEpic = (projectId, id) =>
  client.delete(`/projects/${projectId}/epics/${id}`);
