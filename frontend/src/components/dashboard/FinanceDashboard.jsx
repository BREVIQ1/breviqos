import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { DollarSign, Clock, AlertTriangle, TrendingUp, ArrowRight } from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from 'recharts';
import { getFinanceOverview, getExpenses } from '../../api/finance.api';
import KPICard from '../ui/KPICard';
import Badge from '../ui/Badge';
import { SkeletonRect } from '../ui/Skeleton';

const EXPENSE_STATUS_VARIANT = {
  PENDING: 'warning', APPROVED: 'success', REJECTED: 'danger', REIMBURSED: 'default',
};

export default function FinanceDashboard() {
  const { data: finance, isLoading: financeLoading } = useQuery({
    queryKey: ['finance-overview'],
    queryFn: getFinanceOverview,
  });

  const { data: expensesData, isLoading: expensesLoading } = useQuery({
    queryKey: ['expenses-pending'],
    queryFn: () => getExpenses({ status: 'PENDING' }),
  });

  const f = finance?.data;
  const expenses = expensesData?.data || [];

  const outstanding = parseFloat(f?.outstanding || 0);
  const collected = parseFloat(f?.collected || 0);
  const pendingExpenses = expenses.length;
  const pendingExpenseTotal = expenses.reduce((s, e) => s + parseFloat(e.amount), 0);

  const monthlyData = (f?.monthly_revenue || []).slice(0, 6).reverse().map((m) => ({
    name: new Date(m.month).toLocaleDateString('en-US', { month: 'short' }),
    Revenue: parseFloat(m.revenue),
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {financeLoading ? (
          Array(4).fill(0).map((_, i) => <SkeletonRect key={i} className="h-28 rounded-xl" />)
        ) : (
          <>
            <KPICard icon={DollarSign} value={`$${(outstanding / 1000).toFixed(0)}k`} label="Outstanding" color="warning" />
            <KPICard icon={TrendingUp} value={`$${(collected / 1000).toFixed(0)}k`} label="Collected" color="success" />
            <KPICard icon={Clock} value={pendingExpenses} label="Pending Expenses" color="accent" />
            <KPICard icon={AlertTriangle} value={`$${pendingExpenseTotal.toFixed(0)}`} label="Expenses Total" color="danger" />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Revenue trend */}
        <div className="bg-surface border border-border rounded-xl p-5">
          <h3 className="font-semibold text-text-primary mb-4">Revenue Trend</h3>
          {financeLoading ? (
            <SkeletonRect className="h-40 rounded" />
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#252836" />
                <XAxis dataKey="name" tick={{ fill: '#6B7280', fontSize: 12 }} />
                <YAxis tick={{ fill: '#6B7280', fontSize: 12 }} tickFormatter={(v) => `$${v / 1000}k`} />
                <Tooltip
                  contentStyle={{ background: '#13151C', border: '1px solid #252836', borderRadius: 8 }}
                  formatter={(v) => [`$${v.toLocaleString()}`, 'Revenue']}
                />
                <Line type="monotone" dataKey="Revenue" stroke="#6366F1" strokeWidth={2} dot={{ r: 4, fill: '#6366F1' }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Profitability table */}
        <div className="bg-surface border border-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-text-primary">Project Margins</h3>
            <Link to="/finance" className="text-xs text-accent hover:underline flex items-center gap-1">
              Reports <ArrowRight size={12} />
            </Link>
          </div>
          {financeLoading ? (
            <div className="flex flex-col gap-2">
              {Array(4).fill(0).map((_, i) => <SkeletonRect key={i} className="h-8 rounded" />)}
            </div>
          ) : (
            <div className="flex flex-col gap-2 text-sm">
              {(f?.profitability || []).slice(0, 5).map((p) => (
                <div key={p.id} className="flex items-center justify-between">
                  <span className="text-text-secondary truncate max-w-[60%]">{p.name}</span>
                  <div className="flex items-center gap-3 text-xs font-mono">
                    <span className="text-text-muted">${parseFloat(p.invoiced_total || 0).toLocaleString()}</span>
                    <span className={parseFloat(p.margin || 0) >= 20 ? 'text-success' : 'text-danger'}>
                      {parseFloat(p.margin || 0).toFixed(0)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Pending Expenses */}
      {!expensesLoading && expenses.length > 0 && (
        <div className="bg-surface border border-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-text-primary">Pending Expense Approvals</h3>
            <Link to="/finance" className="text-xs text-accent hover:underline">View all</Link>
          </div>
          <div className="flex flex-col gap-2">
            {expenses.slice(0, 5).map((e) => (
              <div key={e.id} className="flex items-center gap-4 px-3 py-2.5 bg-surface-2 rounded-lg text-sm">
                <span className="flex-1 text-text-primary truncate">{e.description}</span>
                <span className="font-mono text-text-primary">${parseFloat(e.amount).toFixed(2)}</span>
                <Badge variant={EXPENSE_STATUS_VARIANT[e.status] || 'default'} size="sm">{e.status}</Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
