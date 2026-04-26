import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';

// Layouts
import AppLayout from './layouts/AppLayout';
import PublicLayout from './layouts/PublicLayout';
import ClientPortalLayout from './layouts/ClientPortalLayout';

// Auth pages
import LoginPage from './pages/auth/LoginPage';
import ClientLoginPage from './pages/auth/ClientLoginPage';
import ChangePasswordPage from './pages/auth/ChangePasswordPage';

// App pages
import DashboardPage from './pages/dashboard/DashboardPage';
import ProjectsPage from './pages/projects/ProjectsPage';
import ProjectDetailPage from './pages/projects/ProjectDetailPage';
import GoalsPage from './pages/goals/GoalsPage';
import TimePage from './pages/time/TimePage';
import FinancePage from './pages/finance/FinancePage';
import PeoplePage from './pages/people/PeoplePage';
import PersonDetailPage from './pages/people/PersonDetailPage';
import SettingsPage from './pages/settings/SettingsPage';

// Portal pages
import PortalPage from './pages/portal/PortalPage';
import PortalProjectPage from './pages/portal/PortalProjectPage';

// Stores
import useAuthStore from './store/authStore';
import { useAuth } from './hooks/useAuth';
import { PageLoader } from './components/ui/LoadingSpinner';

// Wait for Zustand persist to rehydrate from localStorage before routing
function useHydrated() {
  const [hydrated, setHydrated] = useState(
    () => useAuthStore.persist.hasHydrated()
  );
  useEffect(() => {
    if (useAuthStore.persist.hasHydrated()) {
      setHydrated(true);
      return;
    }
    const unsub = useAuthStore.persist.onFinishHydration(() => setHydrated(true));
    return unsub;
  }, []);
  return hydrated;
}

// ------------------------------------------------------------------
// ProtectedRoute — redirects to login if unauthenticated
// ------------------------------------------------------------------
function ProtectedRoute({ children, allowedRoles }) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const hydrated = useHydrated();
  const location = useLocation();

  if (!hydrated || isLoading) return <PageLoader />;

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    if (user.role === 'CLIENT') return <Navigate to="/portal" replace />;
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

// ------------------------------------------------------------------
// ClientRoute — only for CLIENT role
// ------------------------------------------------------------------
function ClientRoute({ children }) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const hydrated = useHydrated();

  if (!hydrated || isLoading) return <PageLoader />;

  if (!isAuthenticated) {
    return <Navigate to="/client-login" replace />;
  }

  if (user?.role !== 'CLIENT') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

// ------------------------------------------------------------------
// Root redirect — authenticated users go to dashboard or portal
// ------------------------------------------------------------------
function RootRedirect() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const hydrated = useHydrated();

  if (!hydrated || isLoading) return <PageLoader />;

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role === 'CLIENT') return <Navigate to="/portal" replace />;
  return <Navigate to="/dashboard" replace />;
}

// ------------------------------------------------------------------
// App
// ------------------------------------------------------------------
const INTERNAL_ROLES = ['PARTNER', 'PROJECT_MANAGER', 'CONSULTANT', 'FINANCE_ADMIN'];

export default function App() {
  return (
    <Routes>
      {/* Root */}
      <Route path="/" element={<RootRedirect />} />

      {/* Public routes */}
      <Route element={<PublicLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/client-login" element={<ClientLoginPage />} />
        <Route path="/change-password" element={<ChangePasswordPage />} />
      </Route>

      {/* Internal app routes (all internal roles) */}
      <Route
        element={
          <ProtectedRoute allowedRoles={INTERNAL_ROLES}>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/projects/:id" element={<ProjectDetailPage />} />
        <Route path="/goals" element={<GoalsPage />} />
        <Route
          path="/time"
          element={
            <ProtectedRoute allowedRoles={['PARTNER', 'PROJECT_MANAGER', 'CONSULTANT']}>
              <TimePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/finance/*"
          element={
            <ProtectedRoute allowedRoles={['PARTNER', 'FINANCE_ADMIN']}>
              <FinancePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/people"
          element={
            <ProtectedRoute allowedRoles={['PARTNER', 'PROJECT_MANAGER']}>
              <PeoplePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/people/:id"
          element={
            <ProtectedRoute allowedRoles={['PARTNER', 'PROJECT_MANAGER']}>
              <PersonDetailPage />
            </ProtectedRoute>
          }
        />
        <Route path="/settings/*" element={<SettingsPage />} />
      </Route>

      {/* Client portal routes */}
      <Route
        element={
          <ClientRoute>
            <ClientPortalLayout />
          </ClientRoute>
        }
      >
        <Route path="/portal" element={<PortalPage />} />
        <Route path="/portal/:projectId" element={<PortalProjectPage />} />
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
