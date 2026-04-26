import client from './client';

export const getFinanceOverview = () =>
  client.get('/finance/overview');

export const getProjectFinance = (id) =>
  client.get(`/finance/projects/${id}`);

// Expenses
export const getExpenses = (params) =>
  client.get('/finance/expenses', { params });

export const createExpense = (data) =>
  client.post('/finance/expenses', data);

export const updateExpense = (id, data) =>
  client.patch(`/finance/expenses/${id}`, data);

export const approveExpense = (id) =>
  client.post(`/finance/expenses/${id}/approve`);

export const rejectExpense = (id, reason) =>
  client.post(`/finance/expenses/${id}/reject`, { reason });

// Invoices
export const getInvoices = (params) =>
  client.get('/finance/invoices', { params });

export const createInvoice = (data) =>
  client.post('/finance/invoices', data);

export const getInvoice = (id) =>
  client.get(`/finance/invoices/${id}`);

export const updateInvoice = (id, data) =>
  client.patch(`/finance/invoices/${id}`, data);

export const sendInvoice = (id) =>
  client.post(`/finance/invoices/${id}/send`);

export const markInvoicePaid = (id) =>
  client.post(`/finance/invoices/${id}/mark-paid`);

// Reports
export const getUtilizationReport = (params) =>
  client.get('/finance/reports/utilization', { params });

export const getProfitabilityReport = (params) =>
  client.get('/finance/reports/profitability', { params });
