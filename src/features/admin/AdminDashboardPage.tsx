import { Link } from 'react-router-dom';
import { ErrorState, Loading, PageHeader } from '@/components/ui';
import { getAdminStats, type AdminStats } from '@/data/admin';
import { useAsync } from '@/hooks/useAsync';
import { formatNaira } from '@/lib/format';
import { AdminGate } from './AdminGate';

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="admin-stat card">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function Dashboard() {
  const state = useAsync(getAdminStats);

  if (state.loading && !state.data) return <Loading label="Loading the dashboard…" />;
  if (state.error || !state.data) {
    return (
      <ErrorState
        title="Couldn't load the dashboard"
        message={state.error ?? 'Please try again.'}
        onRetry={state.reload}
      />
    );
  }

  const stats: AdminStats = state.data;
  return (
    <>
      <section className="admin-stats" aria-label="Operations summary">
        <StatCard label="Pending trades" value={stats.pendingTrades} />
        <StatCard label="Pending KYC" value={stats.pendingKyc} />
        <StatCard label="Total users" value={stats.totalUsers} />
        <StatCard
          label="Approved trade volume"
          value={formatNaira(stats.approvedTradeVolumeKobo, false)}
        />
      </section>
      <section className="admin-section" aria-labelledby="admin-queues-title">
        <h2 id="admin-queues-title">Queues</h2>
        <nav className="admin-queue-links card" aria-label="Operations queues">
          <Link to="/app/admin/trades">
            <span>Trade submissions</span><strong>{stats.pendingTrades}</strong>
          </Link>
          <Link to="/app/admin/kyc">
            <span>KYC submissions</span><strong>{stats.pendingKyc}</strong>
          </Link>
          <Link to="/app/admin/transactions">Transactions</Link>
          <Link to="/app/admin/users">User directory</Link>
          <Link to="/app/admin/gift-card-rates">Gift-card brands</Link>
        </nav>
      </section>
    </>
  );
}

export function AdminDashboardPage() {
  return (
    <AdminGate>
      <main className="admin-page">
        <PageHeader
          eyebrow="Operations"
          title="Admin dashboard"
          description="Review submissions and monitor live account activity."
        />
        <Dashboard />
      </main>
    </AdminGate>
  );
}
