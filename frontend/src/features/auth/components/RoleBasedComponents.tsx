import React, { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Loading } from '@shared/components';
import { UserRole } from '@hotelsonweb/shared';

interface RequireAuthProps {
  children: ReactNode;
  redirectTo?: string;
  onRequireLogin?: () => void;
}

export const RequireAuth = ({ children, redirectTo = '/login', onRequireLogin }: RequireAuthProps) => {
  const { user, isRestoringSession } = useAuth();
  const location = useLocation();

  if (isRestoringSession) {
    return <Loading message="Authenticating..." size="medium" />;
  }
  
  if (!user) {
    if (typeof onRequireLogin === 'function') {
      onRequireLogin();
      return null;
    }
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

interface RequireRoleProps {
  children: ReactNode;
  allowedRoles: UserRole[];
  redirectTo?: string;
  fallback?: ReactNode;
}

export const RequireRole = ({
  children,
  allowedRoles,
  redirectTo = '/unauthorized',
  fallback,
}: RequireRoleProps) => {
  const { user, isRestoringSession, isAuthenticated } = useAuth();
  const location = useLocation();

  if (isRestoringSession) {
    return <Loading message="Verifying permissions..." size="medium" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user?.role && !allowedRoles.includes(user.role)) {
    if (fallback !== undefined) {
      return <>{fallback}</>;
    }
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  return <>{children}</>;
};
