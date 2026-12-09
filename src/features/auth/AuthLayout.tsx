import { useId, type ReactNode } from 'react';
import { Check, ShieldCheck } from 'lucide-react';
import { Logo, SecureNote } from '@/components/ui';
import './auth.css';

interface AuthLayoutProps {
  eyebrow: string;
  title: string;
  description: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthLayout({
  eyebrow,
  title,
  description,
  children,
  footer,
}: AuthLayoutProps) {
  const titleId = useId();

  return (
    <div className="auth-shell">
      <aside className="auth-brand">
        <Logo inverse />
        <div className="auth-brand__content">
          <span className="auth-brand__eyebrow">Your money, in motion</span>
          <h2>Trade. Pay.<br />Move forward.</h2>
          <p>Turn gift cards into Naira, pay everyday bills, and keep track of your money in one place.</p>
          <div className="auth-brand__points">
            <span><Check size={16} aria-hidden="true" />Simple, guided transactions</span>
            <span><Check size={16} aria-hidden="true" />Clear status at every step</span>
            <span><Check size={16} aria-hidden="true" />Support when you need it</span>
          </div>
        </div>
        <div className="auth-brand__security">
          <ShieldCheck size={19} aria-hidden="true" />
          <span>Secure access to your Daniruk account</span>
        </div>
      </aside>
      <main className="auth-main">
        <div className="auth-mobile-logo"><Logo /></div>
        <section className="auth-panel" aria-labelledby={titleId}>
          <header className="auth-header">
            <span className="eyebrow">{eyebrow}</span>
            <h1 id={titleId}>{title}</h1>
            <p>{description}</p>
          </header>
          {children}
          <SecureNote />
          {footer && <div className="auth-footer">{footer}</div>}
        </section>
      </main>
    </div>
  );
}
