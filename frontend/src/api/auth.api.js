import client from './client';

export const login = (email, password) =>
  client.post('/auth/login', { email, password });

export const logout = () =>
  client.post('/auth/logout');

export const refreshToken = () =>
  client.post('/auth/refresh');

export const getMe = () =>
  client.get('/auth/me');

export const updateMe = (data) =>
  client.patch('/auth/me', data);

export const changePassword = (currentPassword, newPassword) =>
  client.post('/auth/change-password', { currentPassword, newPassword });

export const register = (data) =>
  client.post('/auth/register', data);
