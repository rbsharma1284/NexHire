import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './components/ProtectedRoute';

import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPages';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { JobsBrowsePage } from './pages/JobsBrowsePage';
import { JobDetailsPage } from './pages/JobDetailsPage';
import { JobApplyPage } from './pages/JobApplyPage';
import { NotificationsPage } from './pages/NotificationsPage';

import { StudentDashboardPage } from './pages/student/StudentDashboardPage';
import { StudentProfilePage } from './pages/student/StudentProfilePage';
import { StudentApplicationsPage } from './pages/student/StudentApplicationsPage';
import { StudentRecommendedPage } from './pages/student/StudentRecommendedPage';
import { StudentSavedJobsPage } from './pages/student/StudentSavedJobsPage';
import { StudentInterviewsPage } from './pages/student/StudentInterviewsPage';
import { StudentAtsScannerPage } from './pages/student/StudentAtsScannerPage';

import { RecruiterDashboardPage } from './pages/recruiter/RecruiterDashboardPage';
import { RecruiterCompanyPage } from './pages/recruiter/RecruiterCompanyPage';
import { RecruiterJobsPage } from './pages/recruiter/RecruiterJobsPage';
import { RecruiterJobFormPage } from './pages/recruiter/RecruiterJobFormPage';
import { RecruiterApplicantsPage } from './pages/recruiter/RecruiterApplicantsPage';
import { RecruiterInterviewsPage } from './pages/recruiter/RecruiterInterviewsPage';

import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import {
  AdminCompaniesPage,
  AdminJobsPage,
  AdminReportsPage,
  AdminUsersPage,
} from './pages/admin/AdminManagementPages';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/jobs" element={<JobsBrowsePage />} />
            <Route path="/jobs/:id" element={<JobDetailsPage />} />

            {/* Auth Routes */}
            <Route path="/login" element={<AuthPage mode="login" defaultRole="STUDENT" />} />
            <Route path="/register" element={<AuthPage mode="register" defaultRole="STUDENT" />} />
            <Route path="/student/login" element={<AuthPage mode="login" defaultRole="STUDENT" />} />
            <Route path="/student/register" element={<AuthPage mode="register" defaultRole="STUDENT" />} />
            <Route path="/recruiter/login" element={<AuthPage mode="login" defaultRole="RECRUITER" />} />
            <Route path="/recruiter/register" element={<AuthPage mode="register" defaultRole="RECRUITER" />} />
            <Route path="/admin/login" element={<AuthPage mode="login" defaultRole="ADMIN" />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Student Routes */}
            <Route
              path="/jobs/:id/apply"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <JobApplyPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/dashboard"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <StudentDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/profile"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <StudentProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/applications"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <StudentApplicationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/recommended"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <StudentRecommendedPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/saved"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <StudentSavedJobsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/interviews"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <StudentInterviewsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/ats-scanner"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <StudentAtsScannerPage />
                </ProtectedRoute>
              }
            />

            {/* Recruiter Routes */}
            <Route
              path="/recruiter/dashboard"
              element={
                <ProtectedRoute allowedRoles={['RECRUITER']}>
                  <RecruiterDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/recruiter/company"
              element={
                <ProtectedRoute allowedRoles={['RECRUITER']}>
                  <RecruiterCompanyPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/recruiter/jobs"
              element={
                <ProtectedRoute allowedRoles={['RECRUITER']}>
                  <RecruiterJobsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/recruiter/jobs/new"
              element={
                <ProtectedRoute allowedRoles={['RECRUITER']}>
                  <RecruiterJobFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/recruiter/jobs/:id/edit"
              element={
                <ProtectedRoute allowedRoles={['RECRUITER']}>
                  <RecruiterJobFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/recruiter/applicants"
              element={
                <ProtectedRoute allowedRoles={['RECRUITER']}>
                  <RecruiterApplicantsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/recruiter/interviews"
              element={
                <ProtectedRoute allowedRoles={['RECRUITER']}>
                  <RecruiterInterviewsPage />
                </ProtectedRoute>
              }
            />

            {/* Admin Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminUsersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/companies"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminCompaniesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/jobs"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminJobsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reports"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminReportsPage />
                </ProtectedRoute>
              }
            />

            {/* Shared Authenticated Routes */}
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
};

export default App;
