import React, { useState } from 'react';
import { Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { User, Lock, Bell, Building2 } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import useAuthStore from '../../store/authStore';
import useUiStore from '../../store/uiStore';
import { updateMe, changePassword } from '../../api/auth.api';
import Button from '../../components/ui/Button';

const NAV_ITEMS = [
  { path: '/settings/profile', label: 'Profile', icon: User },
  { path: '/settings/security', label: 'Security', icon: Lock },
  { path: '/settings/notifications', label: 'Notifications', icon: Bell },
];

function ProfileSettings() {
  const { user, setUser } = useAuthStore();
  const { addToast } = useUiStore();
  const [form, setForm] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    title: user?.title || '',
    phone: user?.phone || '',
  });

  const { mutate, isPending } = useMutation({
    mutationFn: updateMe,
    onSuccess: (res) => {
      const u = res.data?.data?.user;
      if (u) {
        setUser({
          id: u.id,
          email: u.email,
          firstName: u.first_name,
          lastName: u.last_name,
          role: u.role,
          avatarUrl: u.avatar_url,
        });
      }
      addToast('success', 'Profile updated successfully');
    },
    onError: (err) => addToast('danger', err.response?.data?.message || 'Failed to update profile'),
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-xl text-text-primary">Profile</h2>
        <p className="text-text-muted text-sm mt-0.5">Update your personal information</p>
      </div>

      {/* Avatar */}
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-accent/20 flex items-center justify-center">
          <span className="text-2xl font-bold text-accent">
            {(user?.firstName || user?.email || 'U')[0].toUpperCase()}
          </span>
        </div>
        <div>
          <p className="font-medium text-text-primary">
            {user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : user?.email}
          </p>
          <p className="text-sm text-text-muted">{user?.role?.replace('_', ' ')}</p>
        </div>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); mutate(form); }} className="space-y-4 max-w-lg">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">First Name</label>
            <input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} placeholder="First name" className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors" />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Last Name</label>
            <input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} placeholder="Last name" className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Email</label>
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:border-accent transition-colors" />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Job Title</label>
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., Senior Consultant" className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors" />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Phone</label>
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1 (555) 000-0000" className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors" />
        </div>
        <div className="pt-2">
          <Button type="submit" loading={isPending}>Save Changes</Button>
        </div>
      </form>
    </div>
  );
}

function SecuritySettings() {
  const { addToast } = useUiStore();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  const { mutate, isPending } = useMutation({
    mutationFn: ({ currentPassword, newPassword }) => changePassword(currentPassword, newPassword),
    onSuccess: () => {
      addToast('success', 'Password changed successfully');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    },
    onError: (err) => addToast('danger', err.response?.data?.message || 'Failed to change password'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) {
      addToast('warning', 'New passwords do not match');
      return;
    }
    if (form.newPassword.length < 8) {
      addToast('warning', 'Password must be at least 8 characters');
      return;
    }
    mutate({ currentPassword: form.currentPassword, newPassword: form.newPassword });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-xl text-text-primary">Security</h2>
        <p className="text-text-muted text-sm mt-0.5">Manage your password and security settings</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Current Password</label>
          <input type="password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} required placeholder="••••••••" className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors" />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">New Password</label>
          <input type="password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} required minLength={8} placeholder="Min 8 characters" className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors" />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1.5">Confirm New Password</label>
          <input type="password" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} required placeholder="Confirm password" className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors" />
        </div>
        <div className="pt-2">
          <Button type="submit" loading={isPending}>Change Password</Button>
        </div>
      </form>
    </div>
  );
}

function NotificationSettings() {
  const { addToast } = useUiStore();
  const [prefs, setPrefs] = useState({
    emailTaskAssigned: true,
    emailProjectUpdate: true,
    emailInvoicePaid: true,
    emailMention: true,
    pushNewComment: true,
    pushTaskDue: true,
  });

  const toggle = (key) => setPrefs((p) => ({ ...p, [key]: !p[key] }));

  const notifGroups = [
    {
      label: 'Email Notifications',
      items: [
        { key: 'emailTaskAssigned', label: 'Task assigned to me' },
        { key: 'emailProjectUpdate', label: 'Project status updates' },
        { key: 'emailInvoicePaid', label: 'Invoice paid' },
        { key: 'emailMention', label: 'Mentions in comments' },
      ],
    },
    {
      label: 'In-App Notifications',
      items: [
        { key: 'pushNewComment', label: 'New comment on my tasks' },
        { key: 'pushTaskDue', label: 'Task due date reminders' },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-xl text-text-primary">Notifications</h2>
        <p className="text-text-muted text-sm mt-0.5">Control how you receive notifications</p>
      </div>
      <div className="space-y-6 max-w-lg">
        {notifGroups.map((group) => (
          <div key={group.label}>
            <h3 className="text-sm font-semibold text-text-secondary mb-3">{group.label}</h3>
            <div className="bg-surface border border-border rounded-xl overflow-hidden">
              {group.items.map((item, idx) => (
                <div
                  key={item.key}
                  className={`flex items-center justify-between px-4 py-3 ${idx > 0 ? 'border-t border-border/50' : ''}`}
                >
                  <span className="text-sm text-text-primary">{item.label}</span>
                  <button
                    onClick={() => toggle(item.key)}
                    className={`w-10 h-5 rounded-full transition-colors relative ${prefs[item.key] ? 'bg-accent' : 'bg-border'}`}
                  >
                    <span
                      className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${prefs[item.key] ? 'translate-x-5' : 'translate-x-0.5'}`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
        <Button onClick={() => addToast('success', 'Notification preferences saved')}>
          Save Preferences
        </Button>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <div className="p-6">
      <div className="flex gap-8">
        {/* Sidebar */}
        <nav className="w-44 flex-shrink-0">
          <h1 className="font-display font-bold text-xl text-text-primary mb-4">Settings</h1>
          <div className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                      isActive
                        ? 'bg-accent/15 text-accent'
                        : 'text-text-muted hover:text-text-primary hover:bg-surface-2'
                    }`
                  }
                >
                  <Icon size={15} />
                  {item.label}
                </NavLink>
              );
            })}
          </div>
        </nav>

        {/* Content */}
        <div className="flex-1 min-w-0 bg-surface border border-border rounded-xl p-6">
          <Routes>
            <Route index element={<Navigate to="/settings/profile" replace />} />
            <Route path="profile" element={<ProfileSettings />} />
            <Route path="security" element={<SecuritySettings />} />
            <Route path="notifications" element={<NotificationSettings />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}
