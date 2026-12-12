import { ArrowUpRight, Mail, Menu, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Logo } from '@/components/ui';
import './landing.css';

const navigation = [
  { label: 'Services', to: '/services' },
  { label: 'How it works', to: '/how-it-works' },
  { label: 'Support', to: '/support' },
];

const routeMetadata: Record<string, { title: string; description: string; noindex?: boolean }> = {
  '/': {
    title: 'Daniruk — Trade. Pay. Move forward.',
    description: 'Trade supported gift cards for Naira, manage your wallet, and pay everyday bills with Daniruk.',
  },
  '/services': {
    title: 'Gift Cards, Wallet & Bill Payment Services | Daniruk',
    description: 'Explore Daniruk gift-card trading, NGN transfers, airtime, data, and electricity services.',
  },
  '/how-it-works': {
    title: 'How Gift-Card Trading Works | Daniruk',
    description: 'Learn how to submit a supported gift card, review your Naira quote, and follow the trade outcome with Daniruk.',
  },
  '/terms': {
    title: 'Terms of Use | Daniruk',
    description: 'Read the eligibility, account, identity-review, payment, and acceptable-use terms for Daniruk.',
  },
  '/privacy': {
    title: 'Privacy Notice | Daniruk',
    description: 'Learn how Daniruk handles personal information, privacy rights, retention, security, and account deletion.',
  },
  '/support': {
    title: 'Support & Account Deletion | Daniruk',
    description: 'Contact Daniruk support or start a verified account-deletion request.',
  },
};

function setHeadElement(selector: string, create: () => HTMLElement, attribute: string, value: string) {
  const element = document.querySelector<HTMLElement>(selector) ?? document.head.appendChild(create());
  element.setAttribute(attribute, value);
}

export function PublicLayout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const metadata = routeMetadata[pathname] ?? {
      title: 'Page Not Found | Daniruk',
      description: 'The requested Daniruk page could not be found.',
      noindex: true,
    };
    document.title = metadata.title;
    setHeadElement('meta[name="description"]', () => {
      const meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      return meta;
    }, 'content', metadata.description);
    setHeadElement('meta[name="robots"]', () => {
      const meta = document.createElement('meta');
      meta.setAttribute('name', 'robots');
      return meta;
    }, 'content', metadata.noindex ? 'noindex, nofollow' : 'index, follow');
    setHeadElement('link[rel="canonical"]', () => {
      const link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      return link;
    }, 'href', `https://danirukexchange.com${pathname === '/' ? '/' : pathname}`);

    if (hash) {
      let targetId = hash.slice(1);
      try { targetId = decodeURIComponent(targetId); } catch { /* Keep the literal fragment. */ }
      const target = document.getElementById(targetId);
      if (target) {
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    const heading = document.querySelector<HTMLElement>('#public-main h1');
    heading?.setAttribute('tabindex', '-1');
    heading?.focus({ preventScroll: true });
  }, [pathname, hash]);

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <div className="public-site">
      <a className="skip-link" href="#public-main">Skip to content</a>
      <div className="public-announcement">
        <div className="public-container">
          <span><Sparkles size={13} aria-hidden="true" />Gift cards in. Possibilities out.</span>
          <span><ShieldCheck size={13} aria-hidden="true" />Built for everyday money in Nigeria</span>
        </div>
      </div>
      <header className="public-header">
        <div className="public-header__inner public-container">
          <Logo />
          <nav className="public-header__nav" aria-label="Primary navigation">
            {navigation.map((item) => <Link key={item.label} to={item.to}>{item.label}</Link>)}
          </nav>
          <div className="public-header__actions">
            <Link className="public-header__login" to="/login">Log in</Link>
            <Link className="button button--primary" to="/signup">Create account</Link>
          </div>
          <button
            ref={menuButtonRef}
            type="button"
            className="public-menu-button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
        {menuOpen && (
          <nav id="mobile-navigation" className="public-mobile-nav" aria-label="Mobile navigation">
            {navigation.map((item) => (
              <Link key={item.label} to={item.to} onClick={() => setMenuOpen(false)}>{item.label}</Link>
            ))}
            <Link to="/login" onClick={() => setMenuOpen(false)}>Log in</Link>
            <Link className="button button--accent" to="/signup" onClick={() => setMenuOpen(false)}>Create account</Link>
          </nav>
        )}
      </header>
      <main id="public-main">{children}</main>
      <footer className="public-footer">
        <div className="public-container public-footer__grid">
          <div className="public-footer__brand">
            <Logo inverse />
            <p>A clearer way to turn supported gift cards into Naira and take care of everyday payments in Nigeria.</p>
            <a href="mailto:support@danirukexchange.com"><Mail size={17} aria-hidden="true" />support@danirukexchange.com</a>
          </div>
          <nav aria-label="Footer product links">
            <h2>Explore</h2>
            <Link to="/services">All services</Link>
            <Link to="/signup?next=%2Fapp%2Ftrade">Gift-card trading</Link>
            <Link to="/how-it-works">How it works</Link>
            <Link to="/support">Help &amp; support</Link>
          </nav>
          <nav aria-label="Footer legal links">
            <h2>Legal</h2>
            <Link to="/terms">Terms of Use</Link>
            <Link to="/privacy">Privacy Notice</Link>
            <Link to="/support#account-deletion">Account deletion</Link>
          </nav>
          <div className="public-footer__action">
            <span className="eyebrow">Ready when you are</span>
            <h2>Start with clarity.</h2>
            <Link className="button button--accent" to="/signup">Create your account<ArrowUpRight size={17} aria-hidden="true" /></Link>
          </div>
        </div>
        <div className="public-container public-footer__bottom">
          <span>© {new Date().getFullYear()} Daniruk Exchange</span>
          <span>Made for everyday money in Nigeria.</span>
        </div>
      </footer>
    </div>
  );
}
