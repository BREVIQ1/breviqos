import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Users, Plus, Search, Mail, Shield, UserCheck } from 'lucide-react';
import { getMe, register } from '../../api/auth.api';
import useAuthStore from '../../store/authStore';
import useUiStore from '../../store/uiStore';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import client from '../../api/client';

const ROLE_VARIANTS = {
  PARTNER: 'accent',
  PROJECT_MANAGER: 'info',
  CONSULTANT: 'success',
  FINANCE_ADMIN: 'warning',
  CLIENT: 'default',
};

// Fetch all users via a dedicated people endpoint
const getUsers = (params) => client.get('/users', { params });

function InviteUserModal({ open, onClose }) {
  const queryClient = useQueryClient();
  const { addToast } = useUiStore();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', role: 'CONSULTANT', password: '' });

  const { mutate, isPending } = useMutation({
    mutationFn: register,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      addToast('success', 'User invited successfully');
      onClose();
      setForm({ firstName: '', lastName: '', email: '', role: 'CONSULTANT', password: '' });
    },
    onError: (err) => addToast('danger', err.response?.data?.message || 'Failed to invite user'),
  });

  return (
    <Modal open={open} onClose={onClose} title="Invite Team Member">
      <form onSubmit={(e) => { e.preventDefault(); mutate(form); }} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">First Name *</label>
            <input required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} placeholder="Jane" className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors" />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Last Name</label>
            <input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} placeholder="Doe" className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Email *</label>
          <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="jane@company.com" className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Role *</label>
            <select required value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors">
              <option value="CONSULTANT">Consultant</option>
              <option value="PROJECT_MANAGER">Project Manager</option>
              <option value="FINANCE_ADMIN">Finance Admin</option>
              <option value="CLIENT">Client</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Temporary Password *</label>
            <input required type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Min 8 characters" className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors" />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} type="button">Cancel</Button>
          <Button type="submit" loading={isPending} icon={UserCheck}>Invite User</Button>
        </div>
      </form>
    </Modal>
  );
}

export default function PeoplePage() {
  const { user } = useAuthStore();
  const [search, setSearch] = useState('');
  const [showInvite, setShowInvite] = useState(false);
  const [roleFilter, setRoleFilter] = useState('');

  const canInvite = user?.role === 'PARTNER';

  const { data, isLoading } = useQuery({
    queryKey: ['users', { search, role: roleFilter }],
    queryFn: () => getUsers({ search: search || undefined, role: roleFilter || undefined }),
    select: (res) => {
      const d = res.data?.data;
      return d?.users || [];
    },
  });

  const people = data || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl text-text-primary">People</h1>
          <p className="text-text-muted text-sm mt-0.5">{people.length} team members</p>
        </div>
        {canInvite && (
          <Button icon={Plus} onClick={() => setShowInvite(true)}>
            Invite Member
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search people..."
            className="w-full bg-surface border border-border rounded-lg pl-9 pr-4 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors"
        >
          <option value="">All Roles</option>
          <option value="PARTNER">Partner</option>
          <option value="PROJECT_MANAGER">Project Manager</option>
          <option value="CONSULTANT">Consultant</option>
          <option value="FINANCE_ADMIN">Finance Admin</option>
          <option value="CLIENT">Client</option>
        </select>
      </div>

      {isLoading ? (
        <PageLoader />
      ) : people.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No team members found"
          description={search ? 'Try adjusting your search.' : 'Invite team members to get started.'}
          action={canInvite && <Button icon={Plus} onClick={() => setShowInvite(true)}>Invite Member</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {people.map((person) => (
            <Link
              key={person.id}
              to={`/people/${person.id}`}
              className="bg-surface border border-border rounded-xl p-5 hover:border-border-2 transition-colors"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
                  <span className="text-base font-semibold text-accent">
                    {(person.first_name || person.email || 'U')[0].toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-text-primary truncate">
                    {person.first_name
                      ? `${person.first_name} ${person.last_name || ''}`.trim()
                      : person.email}
                  </p>
                  <p className="text-sm text-text-muted truncate flex items-center gap-1 mt-0.5">
                    <Mail size={11} /> {person.email}
                  </p>
                  <div className="mt-2">
                    <Badge variant={ROLE_VARIANTS[person.role] || 'default'}>
                      <Shield size={10} className="mr-1" />
                      {person.role?.replace('_', ' ')}
                    </Badge>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <InviteUserModal open={showInvite} onClose={() => setShowInvite(false)} />
    </div>
  );
}
