import { useState } from 'react';
import { Check, Copy, Gift, Share2, Users } from 'lucide-react';
import { Button, ErrorState, Loading, PageHeader } from '@/components/ui';
import { getReferralSummary } from '@/data/referrals';
import { useAsync } from '@/hooks/useAsync';
import { formatNaira } from '@/lib/format';
import './referrals.css';

async function copyText(value: string): Promise<void> {
  if (!navigator.clipboard?.writeText) throw new Error('Clipboard access is unavailable.');
  await navigator.clipboard.writeText(value);
}

export function ReferralsPage() {
  const { data: summary, error, loading, reload } = useAsync(() => getReferralSummary());
  const [action, setAction] = useState<'share' | 'copy' | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  async function copyCode() {
    if (!summary) return;
    setAction('copy');
    setFeedback(null);
    try {
      await copyText(summary.code);
      setFeedback({ type: 'success', message: 'Referral code copied.' });
    } catch {
      setFeedback({ type: 'error', message: 'Could not copy the code. Select it and copy it manually.' });
    } finally {
      setAction(null);
    }
  }

  async function shareInvite() {
    if (!summary) return;
    setAction('share');
    setFeedback(null);
    const url = `${window.location.origin}/signup?ref=${encodeURIComponent(summary.code)}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Join me on Daniruk',
          text: `Use my referral code ${summary.code} to join Daniruk.`,
          url,
        });
        setFeedback({ type: 'success', message: 'Invite shared.' });
      } else {
        await copyText(url);
        setFeedback({ type: 'success', message: 'Invite link copied.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Could not share the invite. Copy your referral code and try again.' });
    } finally {
      setAction(null);
    }
  }

  return (
    <div className="referrals-page">
      <PageHeader
        eyebrow="Refer and earn"
        title="Share something good"
        description="Invite friends to Daniruk and track your referral rewards in one place."
      />
      {loading ? (
        <Loading label="Loading your referral summary…" />
      ) : error || !summary ? (
        <ErrorState message={error || 'Your referral summary is unavailable.'} onRetry={() => void reload()} />
      ) : (
        <>
          <section className="referral-invite" aria-labelledby="referral-code-heading">
            <span className="referral-invite__icon"><Gift size={31} aria-hidden="true" /></span>
            <span className="eyebrow">Your personal invite</span>
            <h2 id="referral-code-heading">Give your friends a better way to trade.</h2>
            <p>They use your code when creating their account. Your live invitation and earnings totals appear below.</p>
            <div className="referral-code">
              <span><small>Referral code</small><strong>{summary.code}</strong></span>
              <button type="button" onClick={() => void copyCode()} disabled={action !== null} aria-label="Copy code">
                <Copy size={19} aria-hidden="true" />
              </button>
            </div>
            <Button variant="accent" full onClick={() => void shareInvite()} loading={action === 'share'} disabled={action === 'copy'}>
              <Share2 size={18} aria-hidden="true" /> Share invite
            </Button>
            {feedback && (
              <div className={`referral-feedback referral-feedback--${feedback.type}`} role={feedback.type === 'error' ? 'alert' : 'status'}>
                {feedback.type === 'success' && <Check size={17} aria-hidden="true" />}{feedback.message}
              </div>
            )}
          </section>
          <div className="referral-stats" aria-label="Referral summary">
            <section><Users size={23} aria-hidden="true" /><span>People invited</span><strong>{summary.invitedCount}</strong><small>Friends who joined with your code</small></section>
            <section><Gift size={23} aria-hidden="true" /><span>Total earned</span><strong>{formatNaira(summary.earnedKobo)}</strong><small>Referral rewards earned so far</small></section>
          </div>
          <section className="referral-steps" aria-labelledby="referral-steps-heading">
            <h2 id="referral-steps-heading">How it works</h2>
            <ol>
              <li><span>1</span><div><strong>Share your invite</strong><p>Send your personal link or referral code to a friend.</p></div></li>
              <li><span>2</span><div><strong>They create an account</strong><p>Your friend enters your code during signup.</p></div></li>
              <li><span>3</span><div><strong>Track your rewards</strong><p>Return here for the latest invitation and earnings summary.</p></div></li>
            </ol>
          </section>
        </>
      )}
    </div>
  );
}
