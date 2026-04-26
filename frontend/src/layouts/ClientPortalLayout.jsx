import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import useAuthStore from '../store/authStore';
import { logout as logoutApi } from '../api/auth.api';
import { useQueryClient } from '@tanstack/react-query';

export default function ClientPortalLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleLogout = async () => {
    try {
      await logoutApi();
    } catch {
      // ignore
    }
    localStorage.removeItem('accessToken');
    logout();
    queryClient.clear();
    navigate('/client-login');
  };

  const clientName =
    user?.firstName
      ? `${user.firstName} ${user.lastName || ''}`.trim()
      : user?.email || 'Client';

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      {/* Top Navbar */}
      <header className="h-14 bg-surface border-b border-border flex items-center justify-between px-6 flex-shrink-0">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center">
            <span className="font-display font-bold text-white text-sm">C</span>
          </div>
          <span className="font-display font-bold text-text-primary text-base tracking-tight">
            BreviqOS
          </span>
          <span className="ml-2 text-text-muted text-sm hidden sm:block">Client Portal</span>
        </div>

        {/* Client info + logout */}
        <div className="flex items-center gap-3">
          <span className="text-sm text-text-secondary hidden sm:block">{clientName}</span>
          <div className="w-7 h-7 rounded-full bg-accent/20 flex items-center justify-center">
            <span className="text-xs font-semibold text-accent">
              {clientName[0]?.toUpperCase() || 'C'}
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 text-sm text-text-muted hover:text-danger transition-colors"
          >
            <LogOut size={15} />
            <span className="hidden sm:block">Sign out</span>
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
