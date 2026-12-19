import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { DbProvider } from '@/contexts/DbContext';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { LearnersPage } from '@/pages/LearnersPage';
import { LearnerProfilePage } from '@/pages/LearnerProfilePage';
import { ClassesPage } from '@/pages/ClassesPage';
import { SubjectsPage } from '@/pages/SubjectsPage';
import { FeesPage } from '@/pages/FeesPage';
import { AttendancePage } from '@/pages/AttendancePage';
import { AcademicsPage } from '@/pages/AcademicsPage';
import { ParentPortalPage } from '@/pages/ParentPortalPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import type { AppRole } from '@/types/database';

const queryClient = new QueryClient();

function ProtectedRoute({
  children,
  roles,
}: {
  children: React.ReactNode;
  roles?: AppRole[];
}) {
  const { user, loading, hasRole } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading WallFlex...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !hasRole(...roles)) {
    return <Navigate to={user.roles[0] === 'parent' ? '/parent-portal' : '/'} replace />;
  }
  return <>{children}</>;
}

function HomeRedirect() {
  const { user } = useAuth();
  if (user && user.roles.length === 1 && user.roles[0] === 'parent') {
    return <Navigate to="/parent-portal" replace />;
  }
  return <DashboardPage />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <DbProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<HomeRedirect />} />
                <Route path="parent-portal" element={<ParentPortalPage />} />
                <Route
                  path="learners"
                  element={
                    <ProtectedRoute roles={['school_admin', 'school_head', 'bursar', 'teacher']}>
                      <LearnersPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="learners/:id" element={<LearnerProfilePage />} />
                <Route
                  path="classes"
                  element={
                    <ProtectedRoute roles={['school_admin', 'school_head', 'teacher']}>
                      <ClassesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="subjects"
                  element={
                    <ProtectedRoute roles={['school_admin', 'school_head', 'teacher']}>
                      <SubjectsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="fees"
                  element={
                    <ProtectedRoute roles={['school_admin', 'school_head', 'bursar']}>
                      <FeesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="attendance"
                  element={
                    <ProtectedRoute roles={['school_admin', 'school_head', 'teacher']}>
                      <AttendancePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="academics"
                  element={
                    <ProtectedRoute roles={['school_admin', 'school_head', 'teacher']}>
                      <AcademicsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="reports"
                  element={
                    <ProtectedRoute roles={['school_admin', 'school_head', 'bursar']}>
                      <ReportsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="settings"
                  element={
                    <ProtectedRoute roles={['school_admin']}>
                      <SettingsPage />
                    </ProtectedRoute>
                  }
                />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
          <Toaster position="top-right" richColors closeButton />
        </AuthProvider>
      </DbProvider>
    </QueryClientProvider>
  );
}
