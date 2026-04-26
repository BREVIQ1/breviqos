import React, { useState, useRef, useEffect } from 'react';
import { NavLink, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  FolderKanban,
  Users,
  Target,
  DollarSign,
  Settings,
  Clock,
  Bell,
  Search,
  ChevronLeft,
  ChevronRight,
  LogOut,
  User,
  ChevronDown,
  X,
  CheckCheck,
  AlertCircle,
  Info,
  CheckCircle,
  Sun,
  Moon,
} from 'lucide-react';
import useAuthStore from '../store/authStore';
import useUiStore from '../store/uiStore';
import { useNotifications } from '../hooks/useNotifications';
import { logout as logoutApi } from '../api/auth.api';
import { useQueryClient } from '@tanstack/react-query';

// Nav items per role
const NAV_ITEMS = {
  PARTNER: [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Projects', path: '/projects', icon: FolderKanban },
    { label: 'People', path: '/people', icon: Users },
    { label: 'Goals', path: '/goals', icon: Target },
    { label: 'Finance', path: '/finance', icon: DollarSign },
    { label: 'Settings', path: '/settings', icon: Settings },
  ],
  PROJECT_MANAGER: [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Projects', path: '/projects', icon: FolderKanban },
    { label: 'Goals', path: '/goals', icon: Target },
    { label: 'Time', path: '/time', icon: Clock },
    { label: 'Settings', path: '/settings', icon: Settings },
  ],
  CONSULTANT: [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Projects', path: '/projects', icon: FolderKanban },
    { label: 'Goals', path: '/goals', icon: Target },
    { label: 'Time', path: '/time', icon: Clock },
    { label: 'Settings', path: '/settings', icon: Settings },
  ],
  FINANCE_ADMIN: [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Finance', path: '/finance', icon: DollarSign },
    { label: 'Settings', path: '/settings', icon: Settings },
  ],
  CLIENT: [
    { label: 'Portal', path: '/portal', icon: LayoutDashboard },
  ],
};

// Toast icon helper
function ToastIcon({ type }) {
  const props = { size: 16, className: 'flex-shrink-0' };
  if (type === 'success') return <CheckCircle {...props} className="flex-shrink-0 text-success" />;
  if (type === 'warning') return <AlertCircle {...props} className="flex-shrink-0 text-warning" />;
  if (type === 'danger') return <AlertCircle {...props} className="flex-shrink-0 text-danger" />;
  return <Info {...props} className="flex-shrink-0 text-info" />;
}

// Individual Toast
function Toast({ toast, onRemove }) {
  useEffect(() => {
    const timer = setTimeout(() => onRemove(toast.id), 4000);
    return () => clearTimeout(timer);
  }, [toast.id, onRemove]);

  const borderColor = {
    success: 'border-success',
    warning: 'border-warning',
    danger: 'border-danger',
    info: 'border-info',
  }[toast.type] || 'border-info';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.96 }}
      transition={{ duration: 0.2 }}
      className={`flex items-start gap-3 bg-surface border ${borderColor} rounded-lg px-4 py-3 shadow-xl max-w-sm w-full`}
    >
      <ToastIcon type={toast.type} />
      <p className="text-sm text-text-primary flex-1">{toast.message}</p>
      <button
        onClick={() => onRemove(toast.id)}
        className="text-text-muted hover:text-text-primary transition-colors"
      >
        <X size={14} />
      </button>
    </motion.div>
  );
}

// Toast Container
function ToastContainer() {
  const { toasts, removeToast } = useUiStore();
  return (
    <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-2 items-end">
      <AnimatePresence>
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onRemove={removeToast} />
        ))}
      </AnimatePresence>
    </div>
  );
}

// Notification Panel
function NotificationPanel({ onClose }) {
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();

  return (
    <motion.div
      initial={{ opacity: 0, y: -8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.97 }}
      transition={{ duration: 0.15 }}
      className="absolute right-0 top-full mt-2 w-80 bg-surface border border-border rounded-xl shadow-2xl z-50 overflow-hidden"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <span className="font-semibold text-text-primary text-sm">Notifications</span>
        {unreadCount > 0 && (
          <button
            onClick={() => { markAllRead(); onClose(); }}
            className="text-xs text-accent hover:text-accent-hover flex items-center gap-1"
          >
            <CheckCheck size={12} /> Mark all read
          </button>
        )}
      </div>
      <div className="max-h-80 overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="px-4 py-8 text-center text-text-muted text-sm">
            No notifications
          </div>
        ) : (
          notifications.slice(0, 20).map((n) => (
            <button
              key={n.id}
              onClick={() => { markRead(n.id); onClose(); }}
              className={`w-full text-left px-4 py-3 border-b border-border/50 hover:bg-surface-2 transition-colors ${!n.read ? 'bg-accent/5' : ''}`}
            >
              <div className="flex items-start gap-2">
                {!n.read && (
                  <span className="mt-1.5 w-2 h-2 rounded-full bg-accent flex-shrink-0" />
                )}
                <div className={!n.read ? '' : 'pl-4'}>
                  <p className="text-sm text-text-primary leading-snug">{n.message || n.title}</p>
                  {n.createdAt && (
                    <p className="text-xs text-text-muted mt-0.5">
                      {new Date(n.createdAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </motion.div>
  );
}

// Sidebar Nav Item
function SidebarNavItem({ item, collapsed }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.path}
      className={({ isActive }) =>
        `group relative flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 ${
          isActive
            ? 'bg-accent/15 text-accent'
            : 'text-text-secondary hover:bg-surface-2 hover:text-text-primary'
        } ${collapsed ? 'justify-center' : ''}`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-accent rounded-r-full" />
          )}
          <Icon size={18} className="flex-shrink-0" />
          {!collapsed && (
            <span className="text-sm font-medium truncate">{item.label}</span>
          )}
          {collapsed && (
            <div className="absolute left-full ml-3 px-2 py-1 bg-surface-2 border border-border text-xs text-text-primary rounded-md opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 transition-opacity">
              {item.label}
            </div>
          )}
        </>
      )}
    </NavLink>
  );
}

// Sidebar
function Sidebar({ collapsed, onToggle, navItems, user }) {
  return (
    <aside
      className={`flex flex-col bg-surface border-r border-border transition-all duration-300 ${
        collapsed ? 'w-16' : 'w-56'
      } flex-shrink-0`}
    >
      {/* Logo */}
      <div className={`flex items-center h-16 border-b border-border px-3 ${collapsed ? 'justify-center' : 'gap-3'}`}>
        <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center flex-shrink-0">
          <span className="font-display font-bold text-white text-sm">B</span>
        </div>
        {!collapsed && (
          <span className="font-display font-bold text-text-primary text-lg tracking-tight">
            BreviqOS
          </span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-4 flex flex-col gap-1 overflow-y-auto">
        {navItems.map((item) => (
          <SidebarNavItem key={item.path} item={item} collapsed={collapsed} />
        ))}
      </nav>

      {/* User info (bottom) */}
      {!collapsed && user && (
        <div className="px-3 py-3 border-t border-border">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-semibold text-accent">
                {user.firstName?.[0] || user.email?.[0] || 'U'}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-text-primary truncate">
                {user.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : user.email}
              </p>
              <p className="text-xs text-text-muted truncate">{user.role}</p>
            </div>
          </div>
        </div>
      )}

      {/* Collapse toggle */}
      <button
        onClick={onToggle}
        className="flex items-center justify-center h-10 border-t border-border text-text-muted hover:text-text-primary hover:bg-surface-2 transition-colors"
      >
        {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
      </button>
    </aside>
  );
}

// Topbar
function Topbar({ user }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { logout } = useAuthStore();
  const { unreadCount } = useNotifications();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const [isLightMode, setIsLightMode] = useState(() => {
    return localStorage.getItem('theme') === 'light';
  });

  useEffect(() => {
    if (isLightMode) {
      document.documentElement.classList.add('light-theme');
      localStorage.setItem('theme', 'light');
    } else {
      document.documentElement.classList.remove('light-theme');
      localStorage.setItem('theme', 'dark');
    }
  }, [isLightMode]);

  const handleLogout = async () => {
    try {
      await logoutApi();
    } catch {
      // ignore
    }
    localStorage.removeItem('accessToken');
    logout();
    queryClient.clear();
    navigate('/login');
  };

  const initials = user?.firstName
    ? `${user.firstName[0]}${user.lastName?.[0] || ''}`.toUpperCase()
    : user?.email?.[0]?.toUpperCase() || 'U';

  return (
    <header className="h-16 flex items-center gap-4 px-6 bg-surface border-b border-border flex-shrink-0">
      {/* Search */}
      <div className="flex-1 max-w-md">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder="Search projects, tasks..."
            className="w-full bg-surface-2 border border-border rounded-lg pl-9 pr-4 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-accent transition-colors"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        {user?.role === 'PARTNER' && (
          <button
            onClick={() => setIsLightMode(!isLightMode)}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-2 transition-colors"
          >
            {isLightMode ? <Moon size={18} /> : <Sun size={18} />}
          </button>
        )}
        
        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => {
              setShowNotifications((v) => !v);
              setShowUserMenu(false);
            }}
            className="relative w-9 h-9 flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-2 transition-colors"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-accent rounded-full flex items-center justify-center text-[10px] text-white font-bold">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
          <AnimatePresence>
            {showNotifications && (
              <NotificationPanel onClose={() => setShowNotifications(false)} />
            )}
          </AnimatePresence>
        </div>

        {/* User menu */}
        <div ref={userMenuRef} className="relative">
          <button
            onClick={() => {
              setShowUserMenu((v) => !v);
              setShowNotifications(false);
            }}
            className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-surface-2 transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-accent/20 flex items-center justify-center">
              <span className="text-xs font-semibold text-accent">{initials}</span>
            </div>
            <span className="text-sm font-medium text-text-primary hidden sm:block">
              {user?.firstName || user?.email?.split('@')[0] || 'User'}
            </span>
            <ChevronDown size={14} className="text-text-muted hidden sm:block" />
          </button>
          <AnimatePresence>
            {showUserMenu && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.97 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 top-full mt-2 w-48 bg-surface border border-border rounded-xl shadow-2xl z-50 overflow-hidden py-1"
              >
                <div className="px-4 py-2 border-b border-border/50">
                  <p className="text-sm font-medium text-text-primary truncate">
                    {user?.firstName
                      ? `${user.firstName} ${user.lastName || ''}`.trim()
                      : user?.email}
                  </p>
                  <p className="text-xs text-text-muted truncate">{user?.email}</p>
                </div>
                <NavLink
                  to="/settings/profile"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-2 px-4 py-2 text-sm text-text-secondary hover:bg-surface-2 hover:text-text-primary transition-colors"
                >
                  <User size={14} /> Profile
                </NavLink>
                <NavLink
                  to="/settings"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-2 px-4 py-2 text-sm text-text-secondary hover:bg-surface-2 hover:text-text-primary transition-colors"
                >
                  <Settings size={14} /> Settings
                </NavLink>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-danger hover:bg-surface-2 transition-colors"
                >
                  <LogOut size={14} /> Sign out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}

// Page transition variants
const pageVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
};

export default function AppLayout() {
  const { user } = useAuthStore();
  const { sidebarCollapsed, toggleSidebar } = useUiStore();
  const location = useLocation();

  const role = user?.role || 'CONSULTANT';
  const navItems = NAV_ITEMS[role] || NAV_ITEMS.CONSULTANT;

  return (
    <div className="flex h-screen bg-bg overflow-hidden">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={toggleSidebar}
        navItems={navItems}
        user={user}
      />
      <div className="flex flex-col flex-1 min-w-0">
        <Topbar user={user} />
        <main className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.12, ease: 'easeOut' }}
              className="h-full"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <ToastContainer />
    </div>
  );
}
