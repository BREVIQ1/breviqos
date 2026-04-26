import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  DollarSign,
  TrendingUp,
  FileText,
  Receipt,
  Plus,
  Check,
  X,
  Send,
  Eye,
  BarChart2,
  Users,
} from 'lucide-react';
import {
  getFinanceOverview,
  getExpenses,
  createExpense,
  approveExpense,
  rejectExpense,
  getInvoices,
  createInvoice,
  sendInvoice,
  markInvoicePaid,
  getUtilizationReport,
  getProfitabilityReport,
} from '../../api/finance.api';
import useAuthStore from '../../store/authStore';
import useUiStore from '../../store/uiStore';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import StatCard from '../../components/ui/StatCard';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const EXPENSE_STATUS_VARIANTS = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
};

const INVOICE_STATUS_VARIANTS = {
  DRAFT: 'default',
  SENT: 'info',
  PAID: 'success',
  OVERDUE: 'danger',
  CANCELLED: 'default',
};

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount || 0);
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface border border-border rounded-lg px-3 py-2 shadow-xl">
      <p className="text-xs text-text-muted mb-1">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} className="text-xs font-medium" style={{ color: entry.color }}>
          {entry.name}: {typeof entry.value === 'number' && entry.value > 1000 ? formatCurrency(entry.value) : entry.value}
        </p>
      ))}
    </div>
  );
}

function CreateExpenseModal({ open, onClose }) {
  const queryClient = useQueryClient();
  const { addToast } = useUiStore();
  const [form, setForm] = useState({ description: '', amount: '', category: 'OTHER', date: new Date().toISOString().split('T')[0] });

  const { mutate, isPending } = useMutation({
    mutationFn: createExpense,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['finance-overview'] });
      addToast('success', 'Expense submitted');
      onClose();
      setForm({ description: '', amount: '', category: 'OTHER', date: new Date().toISOString().split('T')[0] });
    },
    onError: (err) => addToast('danger', err.response?.data?.message || 'Failed to submit expense'),
  });

  return (
    <Modal open={open} onClose={onClose} title="Submit Expense">
      <form onSubmit={(e) => { e.preventDefault(); mutate({ ...form, amount: Number(form.amount) }); }} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Description *</label>
          <input required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="e.g., Client dinner, Software subscription" className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Amount (₹) *</label>
            <input required type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0.00" className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors" />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Date *</label>
            <input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Category</label>
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors">
            <option value="TRAVEL">Travel</option>
            <option value="MEALS">Meals & Entertainment</option>
            <option value="SOFTWARE">Software & Tools</option>
            <option value="EQUIPMENT">Equipment</option>
            <option value="TRAINING">Training</option>
            <option value="OTHER">Other</option>
          </select>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} type="button">Cancel</Button>
          <Button type="submit" loading={isPending}>Submit Expense</Button>
        </div>
      </form>
    </Modal>
  );
}

function CreateInvoiceModal({ open, onClose }) {
  const queryClient = useQueryClient();
  const { addToast } = useUiStore();
  const [form, setForm] = useState({ clientId: '', amount: '', dueDate: '', description: 'Services rendered' });

  const { data: clients = [] } = useQuery({
    queryKey: ['clients'],
    queryFn: () => import('../../api/client').then(({ default: c }) => c.get('/clients')),
    select: (res) => res.data?.data?.clients || [],
    enabled: open,
  });

  const { mutate, isPending } = useMutation({
    mutationFn: createInvoice,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['finance-overview'] });
      addToast('success', 'Invoice created');
      onClose();
      setForm({ clientId: '', amount: '', dueDate: '', description: 'Services rendered' });
    },
    onError: (err) => addToast('danger', err.response?.data?.message || 'Failed to create invoice'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    mutate({
      clientId: form.clientId,
      dueDate: form.dueDate,
      lineItems: [{ description: form.description || 'Services', quantity: 1, unitPrice: Number(form.amount) }],
    });
  };

  return (
    <Modal open={open} onClose={onClose} title="New Invoice">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Client *</label>
          <select required value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors">
            <option value="">Select client...</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Amount (₹) *</label>
            <input required type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0.00" className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors" />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Due Date *</label>
            <input required type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Description</label>
          <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Services rendered" className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors" />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} type="button">Cancel</Button>
          <Button type="submit" loading={isPending}>Create Invoice</Button>
        </div>
      </form>
    </Modal>
  );
}

export default function FinancePage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const { addToast } = useUiStore();
  const [activeTab, setActiveTab] = useState('overview');
  const [showCreateExpense, setShowCreateExpense] = useState(false);
  const [showCreateInvoice, setShowCreateInvoice] = useState(false);
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const canApprove = ['PARTNER', 'FINANCE_ADMIN'].includes(user?.role);
  const canCreateInvoice = ['PARTNER', 'FINANCE_ADMIN'].includes(user?.role);

  const { data: overview } = useQuery({
    queryKey: ['finance-overview'],
    queryFn: getFinanceOverview,
    select: (res) => res.data?.data,
  });

  const { data: expenses = [], isLoading: expensesLoading } = useQuery({
    queryKey: ['expenses'],
    queryFn: () => getExpenses({}),
    select: (res) => {
      const d = res.data?.data;
      return d?.expenses || [];
    },
  });

  const { data: invoices = [], isLoading: invoicesLoading } = useQuery({
    queryKey: ['invoices'],
    queryFn: () => getInvoices({}),
    select: (res) => {
      const d = res.data?.data;
      return d?.invoices || [];
    },
  });

  const { data: utilization } = useQuery({
    queryKey: ['utilization-report'],
    queryFn: () => getUtilizationReport({}),
    enabled: activeTab === 'reports',
    select: (res) => res.data?.data,
  });

  const approveMutation = useMutation({
    mutationFn: approveExpense,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['expenses'] }); addToast('success', 'Expense approved'); },
    onError: () => addToast('danger', 'Failed to approve'),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }) => rejectExpense(id, reason),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['expenses'] }); addToast('success', 'Expense rejected'); },
    onError: () => addToast('danger', 'Failed to reject'),
  });

  const sendInvoiceMutation = useMutation({
    mutationFn: sendInvoice,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['invoices'] }); addToast('success', 'Invoice sent'); },
    onError: () => addToast('danger', 'Failed to send invoice'),
  });

  const markPaidMutation = useMutation({
    mutationFn: markInvoicePaid,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['invoices'] }); addToast('success', 'Invoice marked as paid'); },
    onError: () => addToast('danger', 'Failed to update invoice'),
  });

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart2 },
    { id: 'expenses', label: 'Expenses', icon: Receipt },
    { id: 'invoices', label: 'Invoices', icon: FileText },
    { id: 'reports', label: 'Reports', icon: TrendingUp },
  ];

  // Build merged monthly chart data from real API data
  const buildMonthlyChart = () => {
    const revenueRows = overview?.monthlyRevenue || [];
    const expenseRows = overview?.monthlyExpenses || [];
    const monthMap = {};
    revenueRows.forEach((r) => {
      const label = new Date(r.month).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      monthMap[label] = { month: label, revenue: parseFloat(r.revenue) || 0, expenses: 0 };
    });
    expenseRows.forEach((r) => {
      const label = new Date(r.month).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      if (!monthMap[label]) monthMap[label] = { month: label, revenue: 0, expenses: 0 };
      monthMap[label].expenses = parseFloat(r.expenses) || 0;
    });
    return Object.values(monthMap).sort((a, b) => new Date(a.month) - new Date(b.month)).slice(-6);
  };
  const revenueData = buildMonthlyChart();

  const profitabilityData = (overview?.projectProfitability || []).slice(0, 8).map((p) => ({
    name: p.name?.length > 12 ? p.name.slice(0, 12) + '…' : p.name,
    revenue: parseFloat(p.invoiced_total) || 0,
    cost: parseFloat(p.total_expenses) + parseFloat(p.time_cost) || 0,
  }));

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl text-text-primary">Finance</h1>
          <p className="text-text-muted text-sm mt-0.5">Revenue, expenses & invoices</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" icon={Receipt} size="sm" onClick={() => setShowCreateExpense(true)}>
            Log Expense
          </Button>
          {canCreateInvoice && (
            <Button icon={Plus} size="sm" onClick={() => setShowCreateInvoice(true)}>
              New Invoice
            </Button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Invoiced" value={formatCurrency(overview?.summary?.total_invoiced)} icon={DollarSign} color="success" />
        <StatCard label="Expenses" value={formatCurrency(overview?.summary?.totalExpenses)} icon={Receipt} color="warning" />
        <StatCard label="Outstanding" value={formatCurrency(overview?.summary?.outstanding)} icon={FileText} color="danger" />
        <StatCard label="Collected" value={formatCurrency(overview?.summary?.collected)} icon={Users} color="accent" />
      </div>

      {/* Tabs */}
      <div className="border-b border-border">
        <nav className="flex gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id ? 'border-accent text-accent' : 'border-transparent text-text-muted hover:text-text-primary'
                }`}
              >
                <Icon size={14} />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Pipeline breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-surface border border-border rounded-xl p-5">
              <p className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">Invoice Pipeline</p>
              {[
                { label: 'Draft', key: 'draft', color: 'bg-text-muted' },
                { label: 'Sent / Awaiting', key: 'outstanding', color: 'bg-warning' },
                { label: 'Paid / Collected', key: 'collected', color: 'bg-success' },
              ].map(({ label, key, color }) => (
                <div key={key} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${color}`} />
                    <span className="text-sm text-text-secondary">{label}</span>
                  </div>
                  <span className="text-sm font-mono font-medium text-text-primary">
                    {formatCurrency(overview?.summary?.[key] || 0)}
                  </span>
                </div>
              ))}
            </div>

            <div className="bg-surface border border-border rounded-xl p-5">
              <p className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">Expense Breakdown</p>
              {[
                { label: 'Pending Approval', key: 'pendingExpenses', color: 'bg-warning' },
                { label: 'Approved', key: 'approvedExpenses', color: 'bg-success' },
                { label: 'Total', key: 'totalExpenses', color: 'bg-accent' },
              ].map(({ label, key, color }) => (
                <div key={key} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${color}`} />
                    <span className="text-sm text-text-secondary">{label}</span>
                  </div>
                  <span className="text-sm font-mono font-medium text-text-primary">
                    {formatCurrency(overview?.summary?.[key] || 0)}
                  </span>
                </div>
              ))}
            </div>

            <div className="bg-surface border border-border rounded-xl p-5">
              <p className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">Net Position</p>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-text-muted">Collected</span>
                    <span className="font-mono text-success font-medium">{formatCurrency(overview?.summary?.collected || 0)}</span>
                  </div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-text-muted">Expenses</span>
                    <span className="font-mono text-danger font-medium">-{formatCurrency(overview?.summary?.totalExpenses || 0)}</span>
                  </div>
                  <div className="border-t border-border pt-2 flex justify-between text-sm font-semibold">
                    <span className="text-text-primary">Net</span>
                    <span className={`font-mono ${(overview?.summary?.collected || 0) - (overview?.summary?.totalExpenses || 0) >= 0 ? 'text-success' : 'text-danger'}`}>
                      {formatCurrency((overview?.summary?.collected || 0) - (overview?.summary?.totalExpenses || 0))}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Revenue vs Expenses chart */}
          <div className="bg-surface border border-border rounded-xl p-5">
            <h2 className="font-semibold text-text-primary mb-4">Revenue vs Expenses — 6 Months</h2>
            {revenueData.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[220px] gap-2">
                <BarChart2 size={28} className="text-text-muted" />
                <p className="text-sm text-text-muted">No financial data yet. Submit expenses or create invoices to see trends.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#252836" />
                  <XAxis dataKey="month" tick={{ fill: '#6B7280', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#6B7280', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v / 1000}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="revenue" name="Revenue" fill="#6366F1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#EF4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Project profitability table */}
          {(overview?.projectProfitability || []).length > 0 && (
            <div className="bg-surface border border-border rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-border">
                <h2 className="font-semibold text-text-primary">Project Profitability</h2>
              </div>
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left px-5 py-3 text-xs font-medium text-text-muted">Project</th>
                    <th className="text-right px-5 py-3 text-xs font-medium text-text-muted">Invoiced</th>
                    <th className="text-right px-5 py-3 text-xs font-medium text-text-muted">Expenses</th>
                    <th className="text-right px-5 py-3 text-xs font-medium text-text-muted">Margin</th>
                  </tr>
                </thead>
                <tbody>
                  {(overview.projectProfitability || []).map((p) => {
                    const invoiced = parseFloat(p.invoiced_total) || 0;
                    const cost = parseFloat(p.total_expenses) || 0;
                    const margin = invoiced > 0 ? ((invoiced - cost) / invoiced) * 100 : 0;
                    return (
                      <tr key={p.id} className="border-b border-border/50 hover:bg-surface-2/40">
                        <td className="px-5 py-3 text-sm text-text-primary">{p.name}</td>
                        <td className="px-5 py-3 text-sm font-mono text-right text-text-primary">{formatCurrency(invoiced)}</td>
                        <td className="px-5 py-3 text-sm font-mono text-right text-danger">{formatCurrency(cost)}</td>
                        <td className="px-5 py-3 text-right">
                          <span className={`text-sm font-mono font-semibold ${margin >= 0 ? 'text-success' : 'text-danger'}`}>
                            {margin.toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'expenses' && (
        <div className="space-y-4">
          {expensesLoading ? (
            <PageLoader />
          ) : expenses.length === 0 ? (
            <EmptyState icon={Receipt} title="No expenses" description="Submit expense reports for approval." action={<Button icon={Plus} size="sm" onClick={() => setShowCreateExpense(true)}>Log Expense</Button>} />
          ) : (
            <div className="bg-surface border border-border rounded-xl overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left px-5 py-3 text-xs font-medium text-text-muted">Title</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-text-muted">Category</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-text-muted">Date</th>
                    <th className="text-right px-5 py-3 text-xs font-medium text-text-muted">Amount</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-text-muted">Status</th>
                    {canApprove && <th className="text-right px-5 py-3 text-xs font-medium text-text-muted">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((exp) => (
                    <tr key={exp.id} className="border-b border-border/50 hover:bg-surface-2/50 transition-colors">
                      <td className="px-5 py-3 text-sm text-text-primary">{exp.description || '—'}</td>
                      <td className="px-5 py-3 text-sm text-text-muted">{exp.category || '—'}</td>
                      <td className="px-5 py-3 text-sm text-text-muted">{exp.date ? new Date(exp.date).toLocaleDateString() : '—'}</td>
                      <td className="px-5 py-3 text-sm text-text-primary text-right font-mono">{formatCurrency(exp.amount)}</td>
                      <td className="px-5 py-3">
                        <Badge variant={EXPENSE_STATUS_VARIANTS[exp.status] || 'default'}>{exp.status}</Badge>
                      </td>
                      {canApprove && (
                        <td className="px-5 py-3 text-right">
                          {exp.status === 'PENDING' && (
                            <div className="flex items-center justify-end gap-2">
                              <button onClick={() => approveMutation.mutate(exp.id)} className="w-7 h-7 flex items-center justify-center rounded-lg bg-success/15 text-success hover:bg-success/25 transition-colors">
                                <Check size={13} />
                              </button>
                              <button onClick={() => { setRejectingId(exp.id); setRejectReason(''); }} className="w-7 h-7 flex items-center justify-center rounded-lg bg-danger/15 text-danger hover:bg-danger/25 transition-colors">
                                <X size={13} />
                              </button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'invoices' && (
        <div className="space-y-4">
          {invoicesLoading ? (
            <PageLoader />
          ) : invoices.length === 0 ? (
            <EmptyState icon={FileText} title="No invoices" description="Create and send invoices to clients." action={canCreateInvoice && <Button icon={Plus} size="sm" onClick={() => setShowCreateInvoice(true)}>New Invoice</Button>} />
          ) : (
            <div className="bg-surface border border-border rounded-xl overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left px-5 py-3 text-xs font-medium text-text-muted">Invoice #</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-text-muted">Client</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-text-muted">Due Date</th>
                    <th className="text-right px-5 py-3 text-xs font-medium text-text-muted">Amount</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-text-muted">Status</th>
                    <th className="text-right px-5 py-3 text-xs font-medium text-text-muted">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="border-b border-border/50 hover:bg-surface-2/50 transition-colors">
                      <td className="px-5 py-3 text-sm font-mono text-text-muted">{inv.invoice_number || `INV-${inv.id?.slice(0, 6)}`}</td>
                      <td className="px-5 py-3 text-sm text-text-primary">{inv.client_name}</td>
                      <td className="px-5 py-3 text-sm text-text-muted">{inv.due_date ? new Date(inv.due_date).toLocaleDateString() : '—'}</td>
                      <td className="px-5 py-3 text-sm text-text-primary text-right font-mono">{formatCurrency(inv.total)}</td>
                      <td className="px-5 py-3">
                        <Badge variant={INVOICE_STATUS_VARIANTS[inv.status] || 'default'}>{inv.status}</Badge>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {canCreateInvoice && inv.status === 'DRAFT' && (
                            <button onClick={() => sendInvoiceMutation.mutate(inv.id)} className="flex items-center gap-1 text-xs text-accent hover:text-accent-hover transition-colors">
                              <Send size={12} /> Send
                            </button>
                          )}
                          {canApprove && inv.status === 'SENT' && (
                            <button onClick={() => markPaidMutation.mutate(inv.id)} className="flex items-center gap-1 text-xs text-success hover:text-success/80 transition-colors">
                              <Check size={12} /> Mark Paid
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-surface border border-border rounded-xl p-5">
              <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
                <Users size={15} className="text-accent" /> Team Utilization
              </h3>
              {utilization?.utilization?.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart
                    data={utilization.utilization.map((u) => ({
                      name: `${u.first_name} ${u.last_name}`,
                      utilization: parseFloat(u.utilization_pct) || 0,
                    }))}
                    layout="vertical"
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#252836" />
                    <XAxis type="number" domain={[0, 100]} tick={{ fill: '#6B7280', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
                    <YAxis type="category" dataKey="name" tick={{ fill: '#9CA3AF', fontSize: 11 }} axisLine={false} tickLine={false} width={80} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="utilization" name="Utilization %" fill="#6366F1" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center py-12 text-text-muted text-sm">
                  No utilization data available
                </div>
              )}
            </div>
            <div className="bg-surface border border-border rounded-xl p-5">
              <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
                <TrendingUp size={15} className="text-success" /> Profitability by Project
              </h3>
              {profitabilityData.length === 0 ? (
                <div className="flex items-center justify-center py-12 text-text-muted text-sm">No project data available</div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={profitabilityData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#252836" />
                    <XAxis type="number" tick={{ fill: '#6B7280', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v / 1000}k`} />
                    <YAxis type="category" dataKey="name" tick={{ fill: '#9CA3AF', fontSize: 11 }} axisLine={false} tickLine={false} width={90} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="revenue" name="Revenue" fill="#10B981" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="cost" name="Cost" fill="#EF4444" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      )}

      <CreateExpenseModal open={showCreateExpense} onClose={() => setShowCreateExpense(false)} />
      <CreateInvoiceModal open={showCreateInvoice} onClose={() => setShowCreateInvoice(false)} />

      <Modal open={!!rejectingId} onClose={() => setRejectingId(null)} title="Reject Expense">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            rejectMutation.mutate({ id: rejectingId, reason: rejectReason });
            setRejectingId(null);
            setRejectReason('');
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Reason for rejection</label>
            <textarea
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              placeholder="Explain why this expense is being rejected..."
              className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors resize-none"
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" type="button" onClick={() => setRejectingId(null)}>Cancel</Button>
            <Button type="submit" variant="danger">Reject Expense</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
