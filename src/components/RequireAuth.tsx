import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loading } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';

export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <Loading label="Restoring your secure session…" />;
  if (status === 'signedOut') {
    const destination = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?next=${encodeURIComponent(destination)}`} replace />;
  }
  return children;
}
