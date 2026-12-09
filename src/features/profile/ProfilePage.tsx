import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  ChevronRight,
  Headphones,
  LogOut,
  ShieldCheck,
  Trash2,
  UserRoundCheck,
  Users,
} from 'lucide-react';
import { Button, KycBadge, Loading, Modal } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useAsync } from '@/hooks/useAsync';
import { getKycStatus } from '@/data/kyc';
import './profile.css';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const kyc = useAsync(getKycStatus);
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  async function confirmLogout() {
    setLoggingOut(true);
    setLogoutError(null);
    try {
      await logout();
      setConfirmingLogout(false);
    } catch {
      setLogoutError('The server could not confirm logout. Your local session has been cleared.');
    } finally {
      setLoggingOut(false);
    }
  }

  if (!user) return <Loading label="Loading your profile…" />;
  const supportSubject = encodeURIComponent(`Account support for ${user.fullName}`);
  const supportBody = encodeURIComponent(`Hello Daniruk support, I need help with the account registered to ${user.email}.`);

  return (
    <div className="profile-page">
      <header className="profile-identity">
        <span className="profile-avatar" aria-hidden="true">{user.avatarInitials}</span>
        <div>
          <span className="eyebrow">Your account</span>
          <h1>{user.fullName}</h1>
          <p>{user.email}</p>
        </div>
      </header>

      <section className="profile-kyc" aria-label="Identity verification status">
        <span className="profile-kyc__icon"><UserRoundCheck size={25} aria-hidden="true" /></span>
        <div>
          <span>Identity verification</span>
          {kyc.loading ? <strong role="status">Checking status…</strong> : kyc.error ? (
            <strong className="profile-kyc__error">Status unavailable <button onClick={() => void kyc.reload()}>Retry</button></strong>
          ) : kyc.data ? <KycBadge status={kyc.data} /> : null}
        </div>
        <Link to="/app/kyc" aria-label="Identity verification details"><ChevronRight size={20} aria-hidden="true" /></Link>
      </section>

      <section className="profile-menu" aria-label="Account shortcuts">
        <Link to="/app/referrals">
          <span className="profile-menu__icon"><Users size={21} aria-hidden="true" /></span>
          <span><strong>Refer and earn</strong><small>Share your code and view your rewards</small></span>
          <ChevronRight size={19} aria-hidden="true" />
        </Link>
        <Link to="/app/notifications">
          <span className="profile-menu__icon"><Bell size={21} aria-hidden="true" /></span>
          <span><strong>Notifications</strong><small>Review your account and trade updates</small></span>
          <ChevronRight size={19} aria-hidden="true" />
        </Link>
        <a href={`mailto:support@danirukexchange.com?subject=${supportSubject}&body=${supportBody}`}>
          <span className="profile-menu__icon"><Headphones size={21} aria-hidden="true" /></span>
          <span><strong>Contact support</strong><small>Email us about your account or a transaction</small></span>
          <ChevronRight size={19} aria-hidden="true" />
        </a>
        <Link to="/support#account-deletion">
          <span className="profile-menu__icon"><Trash2 size={21} aria-hidden="true" /></span>
          <span><strong>Delete account</strong><small>Start a verified account-deletion request</small></span>
          <ChevronRight size={19} aria-hidden="true" />
        </Link>
        {user.role === 'admin' && (
          <Link to="/app/admin" className="profile-menu__admin">
            <span className="profile-menu__icon"><ShieldCheck size={21} aria-hidden="true" /></span>
            <span><strong>Operations admin</strong><small>Review trades, identity checks, and account activity</small></span>
            <ChevronRight size={19} aria-hidden="true" />
          </Link>
        )}
      </section>

      <section className="profile-security" aria-label="Account security">
        <ShieldCheck size={22} aria-hidden="true" />
        <div><strong>Need help with your password or account security?</strong><p>Contact support so the team can help with your specific account.</p></div>
        <a href={`mailto:support@danirukexchange.com?subject=${encodeURIComponent('Account security support')}`}>Get help</a>
      </section>

      <Button variant="danger" full className="profile-logout" onClick={() => setConfirmingLogout(true)}>
        <LogOut size={18} aria-hidden="true" /> Log out
      </Button>
      <p className="profile-footer">Daniruk customer account · Signed in as {user.email}</p>

      {confirmingLogout && (
        <Modal title="Log out of Daniruk?" onClose={() => setConfirmingLogout(false)} closeDisabled={loggingOut}>
          <p>You’ll need your email and password to sign in again on this device.</p>
          {logoutError && <div className="form-error" role="alert">{logoutError}</div>}
          <div className="modal__actions">
            <Button variant="secondary" onClick={() => setConfirmingLogout(false)} disabled={loggingOut}>Stay signed in</Button>
            <Button variant="danger" onClick={() => void confirmLogout()} loading={loggingOut}>Confirm logout</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
