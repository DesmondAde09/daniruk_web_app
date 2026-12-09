import { useState } from 'react';
import { EmptyState, ErrorState, Loading, PageHeader, SelectField, SummaryRow } from '@/components/ui';
import { features } from '@/config';
import type { CryptoHolding, Wallet } from '@/data/types';
import { getWallet } from '@/data/wallet';
import { useAsync } from '@/hooks/useAsync';
import { CopyButton } from './shared';

export function ReceivePage() {
  const wallet = useAsync(() => features.crypto ? getWallet() : Promise.resolve(null));

  if (!features.crypto) {
    return (
      <main>
        <PageHeader eyebrow="Wallet" title="Receive crypto" />
        <EmptyState title="Crypto unavailable" message="Crypto receiving is not enabled for this account." />
      </main>
    );
  }
  if (wallet.loading && !wallet.data) return <Loading label="Loading receiving addresses…" />;
  if (wallet.error || !wallet.data) {
    return <ErrorState title="Couldn't load receiving addresses" message={wallet.error ?? 'Please try again.'} onRetry={wallet.reload} />;
  }
  if (wallet.data.crypto.length === 0) {
    return <EmptyState title="No receiving address" message="No crypto receiving address is available for this wallet." />;
  }
  return <ReceiveAddress wallet={wallet.data} />;
}

function ReceiveAddress({ wallet }: { wallet: Wallet }) {
  const [asset, setAsset] = useState<CryptoHolding['asset']>(wallet.crypto[0].asset);
  const holding = wallet.crypto.find((entry) => entry.asset === asset) ?? wallet.crypto[0];
  return (
    <main>
      <PageHeader eyebrow="Wallet" title="Receive crypto" description="Use the exact address returned for the selected asset." />
      <section className="card">
        <SelectField label="Crypto asset" value={holding.asset} onChange={(event) => setAsset(event.target.value as CryptoHolding['asset'])}>
          {wallet.crypto.map((entry) => <option key={entry.asset} value={entry.asset}>{entry.asset}</option>)}
        </SelectField>
        <SummaryRow label="Available balance" value={`${holding.balance} ${holding.asset}`} />
        <SummaryRow label={`Your ${holding.asset} address`} value={holding.address} />
        <CopyButton value={holding.address} label={`Copy ${holding.asset} address`} feedback={`${holding.asset} address copied`} />
        <p>Only send {holding.asset} to this address. Using another asset or network may make funds unrecoverable.</p>
      </section>
    </main>
  );
}
