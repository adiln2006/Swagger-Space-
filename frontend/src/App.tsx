import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import { useThemeStore } from './store/themeStore';
import { ToastProvider, useToast } from './components/ui/Toast';
import { Sidebar } from './components/ui/Sidebar';
import { Navbar } from './components/ui/Navbar';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { DashboardPage } from './pages/DashboardPage';
import { UserManagementPage } from './pages/UserManagementPage';
import { UserProfilePage } from './pages/UserProfilePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { CreateApiPage } from './pages/CreateApiPage';
import { ApiDetailsPage } from './pages/ApiDetailsPage';
import { EditApiPage } from './pages/EditApiPage';
import { ApiEditorPage } from './pages/ApiEditorPage';
import api from './services/api';

// Route Guard for authenticated users
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuthStore();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <svg className="animate-spin h-8 w-8 text-brand-600" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Syncing Space Session...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

// Route Guard for guest-only pages (login, register, forgot-password)
const GuestRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) {
    return null; // Silent load during redirect check
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

// Route Guard for admin-only pages (user-management)
const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuthStore();

  if (!user || user.role !== 'Admin') {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
};

// Route Guard for editor/admin-only pages (api management edits)
const EditorOrAdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuthStore();

  if (!user || (user.role !== 'Admin' && user.role !== 'Editor')) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
};

// Layout wrapper for authenticated dashboard screens
const DashboardLayout: React.FC = () => {
  const { theme } = useThemeStore();

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar />
        <main className="p-6 md:p-8 flex-1 overflow-y-auto w-full">
          <Routes>
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="apis/create" element={<AdminRoute><CreateApiPage /></AdminRoute>} />
            <Route path="apis/:id" element={<ApiDetailsPage />} />
            <Route path="apis/:id/edit" element={<EditorOrAdminRoute><EditApiPage /></EditorOrAdminRoute>} />
            <Route path="apis/:id/edit-spec" element={<EditorOrAdminRoute><ApiEditorPage /></EditorOrAdminRoute>} />
            <Route path="users" element={<AdminRoute><UserManagementPage /></AdminRoute>} />
            <Route path="profile" element={<UserProfilePage />} />
            <Route path="unauthorized" element={<UnauthorizedPage />} />
            {/* Direct inner redirects inside layout */}
            <Route path="" element={<Navigate to="dashboard" replace />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

const AppContent: React.FC = () => {
  const { token, setAuth, logout, setLoading } = useAuthStore();
  const { toast } = useToast();

  useEffect(() => {
    const initSession = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        // Recover user, org, and workspace contexts
        const response = await api.get('/auth/me');
        const { user, organization, workspace } = response.data;
        setAuth(token, user, organization, workspace);
      } catch (error: any) {
        console.error('Session sync error on refresh:', error);
        logout();
      } finally {
        setLoading(false);
      }
    };

    initSession();

    // Catch unauthorized response interceptor events
    const handleUnauthorized = () => {
      logout();
      toast('Session expired. Please log in again.', 'info');
    };

    window.addEventListener('auth-unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth-unauthorized', handleUnauthorized);
  }, [token, setAuth, logout, setLoading, toast]);

  return (
    <Router>
      <Routes>
        {/* Public Landing View */}
        <Route path="/" element={<LandingPage />} />

        {/* Guest Authentication Views */}
        <Route
          path="/login"
          element={
            <GuestRoute>
              <LoginPage />
            </GuestRoute>
          }
        />
        <Route
          path="/register"
          element={
            <GuestRoute>
              <RegisterPage />
            </GuestRoute>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <GuestRoute>
              <ForgotPasswordPage />
            </GuestRoute>
          }
        />
        <Route
          path="/reset-password/:token"
          element={
            <GuestRoute>
              <ResetPasswordPage />
            </GuestRoute>
          }
        />

        {/* Protected Dashboard Views */}
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        />
      </Routes>
    </Router>
  );
};

export const App: React.FC = () => {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
};
