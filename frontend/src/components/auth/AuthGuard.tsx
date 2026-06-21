import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { verifyAdminToken } from '../../lib/auth';
import { Loading } from '../ui/Loading';

interface AuthGuardProps {
  children: ReactNode;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const { isAuthenticated, adminUser, clearAuth } = useAuthStore();
  const location = useLocation();
  const [checking, setChecking] = useState(true);
  const [valid, setValid] = useState(false);

  useEffect(() => {
    let mounted = true;

    const verify = async () => {
      const token = adminUser?.access_token;
      if (!token) {
        if (mounted) {
          clearAuth();
          setValid(false);
          setChecking(false);
        }
        return;
      }

      const ok = await verifyAdminToken(token);
      if (!mounted) return;

      if (ok) {
        setValid(true);
      } else {
        clearAuth();
        setValid(false);
      }
      setChecking(false);
    };

    void verify();
    return () => { mounted = false; };
  }, [adminUser?.access_token, clearAuth]);

  if (checking) {
    return <Loading fullScreen />;
  }

  if (!isAuthenticated || !valid) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}
