import { useState } from 'react';
import {
  Button,
  ButtonLink,
  EmptyState,
  ErrorState,
  Loading,
  Modal,
  PageHeader,
  SelectField,
  SummaryRow,
  TextField,
} from '@/components/ui';
import { features } from '@/config';
import type { BankAccount, CryptoHolding, Transaction, Wallet } from '@/data/types';
import {
  getBankAccounts,
  getWallet,
  MIN_NGN_WITHDRAWAL_KOBO,
  withdrawCrypto,
  withdrawNgnToBank,
} from '@/data/wallet';
import { useAsync } from '@/hooks/useAsync';
import { formatNaira, nairaToKobo } from '@/lib/format';
import { BankingUnavailable, TransactionResult } from './shared';

export function WithdrawPage() {
  const request = useAsync(() => Promise.all([
    getWallet(),
    features.banking ? getBankAccounts() : Promise.resolve([]),
  ]));
  const bankingUnavailable = features.banking && request.errorStatus === 404;

  if (bankingUnavailable && !features.crypto) return <BankingUnavailable />;
  if (request.loading && !request.data) return <Loading label="Loading withdrawal options…" />;
  if (request.error || !request.data) {
    return <ErrorState title="Couldn't load withdrawal options" message={request.error ?? 'Please try again.'} onRetry={request.reload} />;
  }
  return <WithdrawForm wallet={request.data[0]} accounts={request.data[1]} />;
}

function WithdrawForm({ wallet, accounts }: { wallet: Wallet; accounts: BankAccount[] }) {
  const [mode, setMode] = useState<'bank' | 'crypto'>(features.banking ? 'bank' : 'crypto');
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [amount, setAmount] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState<Transaction | null>(null);
  const account = accounts.find((entry) => entry.id === accountId);
  const amountKobo = nairaToKobo(amount);
  const amountError = !amount
    ? null
    : amountKobo == null
      ? 'Enter a valid amount with at most two decimal places.'
      : amountKobo < MIN_NGN_WITHDRAWAL_KOBO
        ? 'Minimum withdrawal is ₦1,000.'
        : amountKobo > wallet.ngn.balanceKobo
          ? 'Amount exceeds your wallet balance.'
          : null;

  const confirm = async () => {
    if (!account || amountKobo == null) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await withdrawNgnToBank({ accountId: account.id, amountKobo });
      setReviewing(false);
      setCompleted(result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not submit this withdrawal.');
    } finally {
      setSubmitting(false);
    }
  };

  if (completed) return <main><TransactionResult transaction={completed} operation="Withdrawal" /></main>;
  if (!features.banking && !features.crypto) {
    return <EmptyState title="Withdrawal unavailable" message="No withdrawal method is enabled for this account." />;
  }
  if (mode === 'crypto' && features.crypto) return <CryptoWithdrawal wallet={wallet} />;

  return (
    <main>
      <PageHeader eyebrow="Wallet" title="Withdraw" description={`Available balance: ${formatNaira(wallet.ngn.balanceKobo)}`} />
      {features.crypto && (
        <SelectField label="Withdrawal method" value={mode} onChange={(event) => setMode(event.target.value as 'bank' | 'crypto')}>
          <option value="bank">Bank account</option>
          <option value="crypto">Crypto</option>
        </SelectField>
      )}
      {!features.banking || accounts.length === 0 ? (
        <EmptyState
          title="No bank account"
          message="Add a Nigerian bank account before making an NGN withdrawal."
          action={<ButtonLink to="/app/wallet/add-bank-account">Add bank account</ButtonLink>}
        />
      ) : (
        <form className="card" onSubmit={(event) => { event.preventDefault(); setReviewing(true); }}>
          <SelectField label="Bank account" value={accountId} onChange={(event) => setAccountId(event.target.value)}>
            {accounts.map((entry) => (
              <option key={entry.id} value={entry.id}>{entry.bankName} · {entry.accountNumber} · {entry.accountName}</option>
            ))}
          </SelectField>
          <TextField
            label="Withdrawal amount (NGN)"
            inputMode="decimal"
            placeholder="0.00"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            error={amountError ?? undefined}
            hint={`Minimum ${formatNaira(MIN_NGN_WITHDRAWAL_KOBO, false)}; cannot exceed your balance.`}
          />
          <Button type="submit" disabled={!account || amountKobo == null || amountError != null}>Review withdrawal</Button>
        </form>
      )}
      {reviewing && account && amountKobo != null && (
        <Modal title="Confirm withdrawal" onClose={() => setReviewing(false)} closeDisabled={submitting}>
          <SummaryRow label="Bank" value={account.bankName} />
          <SummaryRow label="Account name" value={account.accountName} />
          <SummaryRow label="Account number" value={account.accountNumber} />
          <SummaryRow label="Amount" value={formatNaira(amountKobo)} />
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal__actions">
            <Button variant="secondary" onClick={() => setReviewing(false)} disabled={submitting}>Cancel</Button>
            <Button onClick={confirm} loading={submitting}>Confirm & withdraw</Button>
          </div>
        </Modal>
      )}
    </main>
  );
}


function CryptoWithdrawal({ wallet }: { wallet: Wallet }) {
  const [asset, setAsset] = useState<CryptoHolding['asset']>(wallet.crypto[0]?.asset ?? 'BTC');
  const [address, setAddress] = useState('');
  const [amount, setAmount] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState<Transaction | null>(null);
  const holding = wallet.crypto.find((entry) => entry.asset === asset);
  const numericAmount = Number(amount);
  const amountError = !amount
    ? null
    : !/^\d+(\.\d+)?$/.test(amount) || !Number.isFinite(numericAmount) || numericAmount <= 0
      ? 'Enter a valid crypto amount.'
      : holding && numericAmount > Number(holding.balance)
        ? `Amount exceeds your ${asset} balance.`
        : null;

  const confirm = async () => {
    if (!holding || amountError) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await withdrawCrypto({ asset, address: address.trim(), amount: amount.trim() });
      setReviewing(false);
      setCompleted(result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not submit this withdrawal.');
    } finally {
      setSubmitting(false);
    }
  };

  if (completed) return <main><TransactionResult transaction={completed} operation="Withdrawal" /></main>;
  if (!holding) {
    return <EmptyState title="Crypto unavailable" message="No crypto withdrawal balance is available for this wallet." />;
  }

  return (
    <main>
      <PageHeader eyebrow="Wallet" title="Withdraw crypto" description="Crypto transfers cannot be reversed. Check the asset and address carefully." />
      <form className="card" onSubmit={(event) => { event.preventDefault(); setReviewing(true); }}>
        <SelectField label="Crypto asset" value={asset} onChange={(event) => setAsset(event.target.value as CryptoHolding['asset'])}>
          {wallet.crypto.map((entry) => <option key={entry.asset} value={entry.asset}>{entry.asset}</option>)}
        </SelectField>
        <TextField label={`Recipient ${asset} address`} value={address} onChange={(event) => setAddress(event.target.value)} autoComplete="off" />
        <TextField
          label={`Amount (${asset})`}
          inputMode="decimal"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          error={amountError ?? undefined}
          hint={`Available: ${holding.balance} ${asset}`}
        />
        {error && !reviewing && <p className="form-error" role="alert">{error}</p>}
        <Button type="submit" disabled={!address.trim() || !amount || amountError != null}>Review crypto withdrawal</Button>
      </form>
      {reviewing && holding && (
        <Modal title="Confirm crypto withdrawal" onClose={() => setReviewing(false)} closeDisabled={submitting}>
          <SummaryRow label="Asset" value={asset} />
          <SummaryRow label="Address" value={address.trim()} />
          <SummaryRow label="Amount" value={`${amount} ${asset}`} />
          <p>This transfer cannot be reversed after submission.</p>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal__actions">
            <Button variant="secondary" onClick={() => setReviewing(false)} disabled={submitting}>Cancel</Button>
            <Button onClick={confirm} loading={submitting}>Confirm & withdraw</Button>
          </div>
        </Modal>
      )}
    </main>
  );
}
