import client from './client';

export const getUsers = (params) =>
  client.get('/users', { params });

export const getUser = (id) =>
  client.get(`/users/${id}`);

export const getUserTimeLogs = (id, params) =>
  client.get(`/users/${id}/time-logs`, { params });
