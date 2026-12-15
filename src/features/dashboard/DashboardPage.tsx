import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Eye,
  EyeOff,
  Gift,
  Plane,
  Send,
  Smartphone,
  Users,
  WalletCards,
  Zap,
} from 'lucide-react';
import { features } from '@/config';
import { formatNaira } from '@/lib/format';
import { useAsync } from '@/hooks/useAsync';
import { useAuth } from '@/features/auth/AuthProvider';
import { getCompleteTransactions } from '@/data/transactions';
import { getServices, withUpcomingFlights } from '@/data/services';
import { getWallet } from '@/data/wallet';
import { SecureNote, TransactionRow } from '@/components/ui';
import { GiftCardLogo } from '@/components/GiftCardLogo';
import { getFeaturedGiftCards } from '@/data/trade';
import './dashboard.css';

const serviceIcons = {
  flights: Plane,
  airtime: Smartphone,
  data: Smartphone,
  electricity: Zap,
};

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardPage() {
  const { user } = useAuth();
  const [balanceVisible, setBalanceVisible] = useState(true);
  const wallet = useAsync(getWallet);
  const transactions = useAsync(() => getCompleteTransactions());
  const services = useAsync(getServices);
  const featured = useAsync(getFeaturedGiftCards);
  const firstName = user?.fullName.trim().split(/\s+/)[0] || 'there';
  const availableServices = withUpcomingFlights(services.data ?? []);

  return (
    <div className="dashboard-page">
      <header className="dashboard-hero">
        <div>
          <span className="eyebrow">Your Daniruk wallet</span>
          <h1>{greeting()}, {firstName}</h1>
          <p>Trade gift cards, pay bills, and keep track of your money.</p>
        </div>
      </header>

      <section className="dashboard-wallet" aria-label="NGN wallet balance">
        <div className="dashboard-wallet__topline">
          <span><WalletCards size={18} aria-hidden="true" /> NGN wallet</span>
          <button
            type="button"
            onClick={() => setBalanceVisible((visible) => !visible)}
            aria-label={balanceVisible ? 'Hide balance' : 'Show balance'}
          >
            {balanceVisible ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>
        {wallet.loading ? (
          <div className="dashboard-wallet__skeleton" role="status">Loading balance…</div>
        ) : wallet.error ? (
          <div className="dashboard-inline-error" role="alert">
            <span>{wallet.error}</span>
            <button type="button" onClick={() => void wallet.reload()}>Retry</button>
          </div>
        ) : (
          <strong className="dashboard-wallet__balance">
            {balanceVisible ? formatNaira(wallet.data?.ngn.balanceKobo ?? 0) : '₦ ••••••'}
          </strong>
        )}
        {features.banking && (
          <div className="dashboard-wallet__actions">
            <Link to="/app/wallet/add-money"><ArrowDownLeft size={19} aria-hidden="true" /><span>Deposit</span></Link>
            <Link to="/app/wallet/withdraw"><ArrowUpRight size={19} aria-hidden="true" /><span>Withdraw</span></Link>
            <Link to="/app/wallet/transfer"><Send size={19} aria-hidden="true" /><span>Transfer</span></Link>
          </div>
        )}
      </section>

      <Link to="/app/trade" className="dashboard-trade">
        <span className="dashboard-trade__icon"><Gift size={25} aria-hidden="true" /></span>
        <span><strong>Turn gift cards into cash</strong><small>Check live rates and start a trade</small></span>
        <span className="dashboard-trade__cta">Start a trade <ArrowRight size={17} aria-hidden="true" /></span>
      </Link>

      {(featured.loading || featured.error || Boolean(featured.data?.length)) && (
        <section className="dashboard-section dashboard-featured" aria-labelledby="featured-heading">
          <div className="dashboard-section__heading">
            <div><span className="eyebrow">Selected for you</span><h2 id="featured-heading">Featured gift cards</h2></div>
            <Link to="/app/trade">View all <ArrowRight size={15} aria-hidden="true" /></Link>
          </div>
          {featured.loading ? (
            <p className="dashboard-muted" role="status">Loading featured gift cards…</p>
          ) : featured.error ? (
            <p className="dashboard-muted" role="alert">Featured gift cards could not be loaded. <button onClick={() => void featured.reload()}>Try again</button></p>
          ) : (
            <div className="dashboard-featured__grid">
              {featured.data?.map((brand) => {
                const content = (
                  <>
                    <GiftCardLogo brand={brand} />
                    <span className="dashboard-featured__copy"><strong>{brand.name}</strong><small>{brand.category} · {brand.currencies.join(', ')}</small></span>
                    <span className={brand.isTradingEligible ? 'dashboard-featured__rate' : 'dashboard-featured__unavailable'}>
                      {brand.isTradingEligible ? brand.buyingRatePerDollar > 0 ? `₦${brand.buyingRatePerDollar.toLocaleString('en-NG')}/$` : 'Live rate at quote' : 'Currently unavailable'}
                    </span>
                    {brand.disclaimer && <small className="dashboard-featured__disclaimer">{brand.disclaimer}</small>}
                  </>
                );
                return brand.isTradingEligible ? (
                  <Link className="dashboard-featured__card" to={`/app/trade/${encodeURIComponent(brand.id)}`} key={brand.id}>{content}</Link>
                ) : (
                  <article className="dashboard-featured__card dashboard-featured__card--disabled" aria-label={`${brand.name}, unavailable`} key={brand.id}>{content}</article>
                );
              })}
            </div>
          )}
        </section>
      )}

      <section className="dashboard-section" aria-label="Everyday services">
        <div className="dashboard-section__heading">
          <div><span className="eyebrow">Quick access</span><h2>Everyday services</h2></div>
          <Link to="/app/services">View all <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
        {services.error && <p className="dashboard-muted" role="alert">Services could not be loaded. <button onClick={() => void services.reload()}>Try again</button></p>}
        <div className="dashboard-services">
          {availableServices.map((service) => {
            const Icon = serviceIcons[service.id];
            return (
              <Link key={service.id} to={`/app/services/${service.id}`} className="dashboard-service">
                <Icon size={23} aria-hidden="true" />
                <strong>{service.name}</strong>
                <small>{service.tagline}</small>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="dashboard-grid">
        <section className="dashboard-section dashboard-recent" aria-labelledby="recent-heading">
          <div className="dashboard-section__heading">
            <div><span className="eyebrow">Activity</span><h2 id="recent-heading">Recent transactions</h2></div>
            <Link to="/app/transactions">View all <ArrowRight size={15} aria-hidden="true" /></Link>
          </div>
          {transactions.loading ? (
            <p className="dashboard-muted" role="status">Loading recent activity…</p>
          ) : transactions.error ? (
            <p className="dashboard-muted" role="alert">{transactions.error} <button onClick={() => void transactions.reload()}>Try again</button></p>
          ) : transactions.data?.length ? (
            <div>{transactions.data.slice(0, 3).map((transaction) => (
              <TransactionRow key={transaction.id} transaction={transaction} to={`/app/transactions/${transaction.id}`} />
            ))}</div>
          ) : (
            <div className="dashboard-empty"><Gift size={24} aria-hidden="true" /><p>Your completed trades and payments will appear here.</p></div>
          )}
        </section>

        <Link to="/app/referrals" className="dashboard-referral">
          <span className="dashboard-referral__icon"><Users size={27} aria-hidden="true" /></span>
          <span className="eyebrow">Refer and earn</span>
          <h2>Better together.</h2>
          <p>Invite your friends to Daniruk and earn rewards when they join.</p>
          <strong>Share your invite <ArrowRight size={17} aria-hidden="true" /></strong>
        </Link>
      </div>

      <SecureNote>Protected by Daniruk Secure. Your transactions are monitored for your safety.</SecureNote>
    </div>
  );
}
