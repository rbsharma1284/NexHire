import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { Role } from '../types';
import { PageLoader } from './LoadingSkeleton';

export const ProtectedRoute: React.FC<{
  allowedRoles?: Role[];
  children: React.ReactNode;
}> = ({ allowedRoles, children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <PageLoader message="Verifying secure session..." />
      </div>
    );
  }

  if (!user) {
    const loginPath = location.pathname.startsWith('/recruiter')
      ? '/recruiter/login'
      : location.pathname.startsWith('/admin')
      ? '/admin/login'
      : '/student/login';
    return <Navigate to={loginPath} state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallback =
      user.role === 'STUDENT'
        ? '/student/dashboard'
        : user.role === 'RECRUITER'
        ? '/recruiter/dashboard'
        : '/admin/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
};
