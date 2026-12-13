import {
  Bell,
  CircleHelp,
  Gift,
  Grid2X2,
  HandCoins,
  Home,
  Landmark,
  ReceiptText,
  ShieldCheck,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Logo } from '@/components/ui';
import { features } from '@/config';
import { useAuth } from '@/features/auth/AuthProvider';
import { getUnreadCount } from '@/data/notifications';
import { initials } from '@/lib/format';
import './AppShell.css';

const primaryNavigation = [
  { to: '/app', label: 'Home', icon: Home, end: true },
  { to: '/app/services', label: 'Services', icon: Grid2X2 },
  { to: '/app/trade', label: 'Trade', icon: Gift },
  { to: '/app/transactions', label: 'Transactions', icon: ReceiptText },
  { to: '/app/profile', label: 'Profile', icon: UserRound },
];

const pageTitles: [RegExp, string][] = [
  [/\/admin/, 'Operations'],
  [/\/wallet\/add-money/, 'Add money'],
  [/\/wallet\/bank-transfer/, 'Bank transfer'],
  [/\/wallet\/add-bank-account/, 'Add bank account'],
  [/\/wallet\/withdraw/, 'Withdraw funds'],
  [/\/wallet\/transfer/, 'Send money'],
  [/\/services\/airtime/, 'Buy airtime'],
  [/\/services\/data/, 'Buy data'],
  [/\/services\/electricity/, 'Pay electricity'],
  [/\/services\/flights/, 'Flights'],
  [/\/trade/, 'Trade gift cards'],
  [/\/kyc/, 'Identity verification'],
  [/\/transactions/, 'Transactions'],
  [/\/referrals/, 'Refer & earn'],
  [/\/notifications/, 'Notifications'],
  [/\/profile/, 'Your profile'],
  [/\/services/, 'Services'],
];

export function AppShell() {
  const { user } = useAuth();
  const location = useLocation();
  const [unread, setUnread] = useState(0);
  const title = pageTitles.find(([pattern]) => pattern.test(location.pathname))?.[1]
    ?? (user ? `Hello, ${user.fullName.split(' ')[0]}` : 'Daniruk');

  useEffect(() => {
    let active = true;
    getUnreadCount()
      .then((count) => { if (active) setUnread(count); })
      .catch(() => { if (active) setUnread(0); });
    return () => { active = false; };
  }, [location.pathname]);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <aside className="app-sidebar">
        <div className="app-sidebar__logo"><Logo to="/app" /></div>
        <nav className="app-sidebar__nav" aria-label="Main navigation">
          <span className="app-sidebar__label">Workspace</span>
          {primaryNavigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link--active' : ''}`}>
              <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
              <span>{label}</span>
              {label === 'Trade' && <span className="sidebar-link__tag">Earn</span>}
            </NavLink>
          ))}
          <span className="app-sidebar__label app-sidebar__label--second">Manage</span>
          {features.banking && (
            <NavLink to="/app/wallet/add-money" className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link--active' : ''}`}>
              <Landmark size={19} strokeWidth={1.8} /><span>Wallet</span>
            </NavLink>
          )}
          <NavLink to="/app/referrals" className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link--active' : ''}`}>
            <UsersRound size={19} strokeWidth={1.8} /><span>Referrals</span>
          </NavLink>
          <NavLink to="/app/kyc" className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link--active' : ''}`}>
            <ShieldCheck size={19} strokeWidth={1.8} /><span>Verification</span>
          </NavLink>
          {user?.role === 'admin' && (
            <NavLink to="/app/admin" className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link--active' : ''}`}>
              <HandCoins size={19} strokeWidth={1.8} /><span>Operations</span>
            </NavLink>
          )}
        </nav>
        <div className="app-sidebar__bottom">
          <Link to="/support" className="sidebar-link"><CircleHelp size={19} /><span>Help & support</span></Link>
          <div className="sidebar-secure"><ShieldCheck size={18} /><div><strong>Daniruk Secure</strong><span>Monitored around the clock</span></div></div>
          <Link to="/app/profile" className="sidebar-profile">
            <span className="avatar">{user ? initials(user.fullName) : '—'}</span>
            <span><strong>{user?.fullName}</strong><small>{user?.email}</small></span>
          </Link>
        </div>
      </aside>

      <div className="app-workspace">
        <header className="app-topbar">
          <div className="app-topbar__mobile-logo"><Logo compact to="/app" /></div>
          <div className="app-topbar__title"><span>Daniruk</span><strong>{title}</strong></div>
          <div className="app-topbar__actions">
            <Link to="/app/notifications" className="icon-button app-notification" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}>
              <Bell size={19} />
              {unread > 0 && <span className="notification-dot" />}
            </Link>
            <Link to="/app/profile" className="avatar" aria-label={`Open profile, ${user ? initials(user.fullName) : 'account'}`}>{user ? initials(user.fullName) : '—'}</Link>
          </div>
        </header>
        <main id="main-content" className="app-page" tabIndex={-1}>
          <Outlet />
        </main>
      </div>

      <nav className="app-bottom-nav" aria-label="Mobile navigation">
        {primaryNavigation.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `bottom-nav-link ${label === 'Trade' ? 'bottom-nav-link--trade' : ''} ${isActive ? 'bottom-nav-link--active' : ''}`}>
            <span className="bottom-nav-link__icon"><Icon size={21} strokeWidth={1.8} /></span>
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
