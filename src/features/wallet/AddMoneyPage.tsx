import { ButtonLink, ErrorState, Loading, PageHeader, SummaryRow } from '@/components/ui';
import { features } from '@/config';
import { getWallet } from '@/data/wallet';
import { useAsync } from '@/hooks/useAsync';
import { formatNaira } from '@/lib/format';
import { BankingUnavailable } from './shared';

export function AddMoneyPage() {
  const wallet = useAsync(() => features.banking ? getWallet() : Promise.resolve(null));

  if (!features.banking) return <BankingUnavailable />;
  if (wallet.loading && !wallet.data) return <Loading label="Loading your wallet…" />;
  if (wallet.error || !wallet.data) {
    return <ErrorState title="Couldn't load your wallet" message={wallet.error ?? 'Please try again.'} onRetry={wallet.reload} />;
  }
  return (
    <main className="add-money-page">
      <PageHeader eyebrow="Wallet" title="Add money" description="Fund your NGN wallet using a confirmed bank transfer." />
      <section className="card">
        <SummaryRow label="NGN wallet balance" value={formatNaira(wallet.data.ngn.balanceKobo)} />
      </section>
      <div className="choice-grid">
        <ButtonLink to="/app/wallet/bank-transfer" variant="secondary">Bank transfer</ButtonLink>
      </div>
      <p>Your wallet is credited only after the incoming bank transfer is confirmed.</p>
    </main>
  );
}
