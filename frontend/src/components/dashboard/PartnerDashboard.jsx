import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { FolderKanban, DollarSign, Users, AlertTriangle, TrendingUp, ArrowRight } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { getFinanceOverview } from '../../api/finance.api';
import { getProjects } from '../../api/projects.api';
import KPICard from '../ui/KPICard';
import Badge from '../ui/Badge';
import ProgressBar from '../ui/ProgressBar';
import { SkeletonRect } from '../ui/Skeleton';

const STATUS_VARIANTS = {
  ACTIVE: 'success', PLANNING: 'accent', ON_HOLD: 'warning',
  COMPLETED: 'default', ARCHIVED: 'default',
};

export default function PartnerDashboard() {
  const { data: finance, isLoading: financeLoading } = useQuery({
    queryKey: ['finance-overview'],
    queryFn: getFinanceOverview,
  });

  const { data: projectsData, isLoading: projectsLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: () => getProjects({ status: 'ACTIVE' }),
  });

  const f = finance?.data?.data;
  const projects = projectsData?.data?.data?.projects || [];

  const monthlyData = (f?.monthly_revenue || []).slice(0, 6).reverse().map((m) => ({
    name: new Date(m.month).toLocaleDateString('en-US', { month: 'short' }),
    Revenue: parseFloat(m.revenue),
  }));

  const totalInvoiced = parseFloat(f?.total_invoiced || 0);
  const outstanding = parseFloat(f?.outstanding || 0);
  const activeCount = projects.length;

  return (
    <div className="flex flex-col gap-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {financeLoading ? (
          Array(4).fill(0).map((_, i) => <SkeletonRect key={i} className="h-28 rounded-xl" />)
        ) : (
          <>
            <KPICard icon={FolderKanban} value={activeCount} label="Active Projects" color="accent" />
            <KPICard
              icon={DollarSign}
              value={`$${(totalInvoiced / 1000).toFixed(0)}k`}
              label="Total Invoiced"
              color="success"
            />
            <KPICard
              icon={TrendingUp}
              value={`$${(outstanding / 1000).toFixed(0)}k`}
              label="Outstanding"
              color="warning"
            />
            <KPICard
              icon={AlertTriangle}
              value={(f?.profitability || []).filter((p) => p.margin < 20).length}
              label="At-Risk Projects"
              color="danger"
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Revenue Chart */}
        <div className="xl:col-span-2 bg-surface border border-border rounded-xl p-5">
          <h3 className="font-semibold text-text-primary mb-4">Monthly Revenue</h3>
          {financeLoading ? (
            <SkeletonRect className="h-48 rounded" />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#252836" />
                <XAxis dataKey="name" tick={{ fill: '#6B7280', fontSize: 12 }} />
                <YAxis tick={{ fill: '#6B7280', fontSize: 12 }} tickFormatter={(v) => `$${v / 1000}k`} />
                <Tooltip
                  contentStyle={{ background: '#13151C', border: '1px solid #252836', borderRadius: 8 }}
                  formatter={(v) => [`$${v.toLocaleString()}`, 'Revenue']}
                />
                <Bar dataKey="Revenue" fill="#6366F1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Project Profitability */}
        <div className="bg-surface border border-border rounded-xl p-5">
          <h3 className="font-semibold text-text-primary mb-4">Project Profitability</h3>
          {financeLoading ? (
            <div className="flex flex-col gap-2">
              {Array(4).fill(0).map((_, i) => <SkeletonRect key={i} className="h-10 rounded" />)}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {(f?.profitability || []).slice(0, 5).map((p) => (
                <div key={p.id}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-text-secondary truncate max-w-[60%]">{p.name}</span>
                    <span className={`font-mono ${parseFloat(p.margin) >= 20 ? 'text-success' : 'text-danger'}`}>
                      {parseFloat(p.margin || 0).toFixed(0)}%
                    </span>
                  </div>
                  <ProgressBar
                    value={Math.max(0, Math.min(100, parseFloat(p.margin || 0)))}
                    color={parseFloat(p.margin) >= 20 ? 'success' : 'danger'}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Active Projects Table */}
      <div className="bg-surface border border-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-text-primary">Active Projects</h3>
          <Link to="/projects" className="text-sm text-accent hover:underline flex items-center gap-1">
            View all <ArrowRight size={14} />
          </Link>
        </div>
        {projectsLoading ? (
          <div className="flex flex-col gap-2">
            {Array(3).fill(0).map((_, i) => <SkeletonRect key={i} className="h-12 rounded" />)}
          </div>
        ) : projects.length === 0 ? (
          <p className="text-text-muted text-sm text-center py-4">No active projects</p>
        ) : (
          <div className="flex flex-col gap-2">
            {projects.map((p) => {
              const budgetUsed = p.budget_total
                ? Math.min(100, ((p.budget_spent || 0) / p.budget_total) * 100)
                : 0;
              return (
                <Link
                  key={p.id}
                  to={`/projects/${p.id}`}
                  className="flex items-center gap-4 px-3 py-2.5 rounded-lg hover:bg-surface-2 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text-primary truncate">{p.name}</p>
                    <p className="text-xs text-text-muted">{p.client?.name}</p>
                  </div>
                  <Badge variant={STATUS_VARIANTS[p.status] || 'default'} size="sm">{p.status}</Badge>
                  <div className="w-24 hidden sm:block">
                    <ProgressBar value={budgetUsed} color={budgetUsed > 90 ? 'danger' : 'accent'} />
                    <p className="text-xs text-text-muted mt-0.5 text-right">{budgetUsed.toFixed(0)}% budget</p>
                  </div>
                  {p.deadline && (
                    <span className="text-xs text-text-muted hidden md:block">
                      {new Date(p.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
