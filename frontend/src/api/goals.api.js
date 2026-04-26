import client from './client';

// Goals
export const getGoals = (params) =>
  client.get('/goals', { params });

export const getGoal = (id) =>
  client.get(`/goals/${id}`);

export const createGoal = (data) =>
  client.post('/goals', data);

export const updateGoal = (id, data) =>
  client.patch(`/goals/${id}`, data);

export const deleteGoal = (id) =>
  client.delete(`/goals/${id}`);

// Key Results
export const getKeyResults = (goalId) =>
  client.get(`/goals/${goalId}/key-results`);

export const createKeyResult = (goalId, data) =>
  client.post(`/goals/${goalId}/key-results`, data);

export const updateKeyResult = (goalId, krId, data) =>
  client.patch(`/goals/${goalId}/key-results/${krId}`, data);

export const deleteKeyResult = (goalId, krId) =>
  client.delete(`/goals/${goalId}/key-results/${krId}`);
