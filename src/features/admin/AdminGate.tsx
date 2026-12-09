import type { ReactNode } from 'react';
import { Loading, PageHeader } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';

export function AdminGate({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();

  if (status === 'loading') return <Loading label="Checking admin access…" />;
  if (user?.role !== 'admin') {
    return (
      <main className="admin-page">
        <PageHeader
          title="Admins only"
          description="This area is for Daniruk operations staff."
        />
      </main>
    );
  }
  return children;
}
