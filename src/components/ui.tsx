import {
  ArrowRight,
  Eye,
  EyeOff,
  Gift,
  LoaderCircle,
  LockKeyhole,
  X,
} from 'lucide-react';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { formatNaira, formatRelativeDate } from '@/lib/format';
import type { KycStatus, Transaction, TransactionStatus } from '@/data/types';

export function Logo({ inverse = false, compact = false, to = '/' }: { inverse?: boolean; compact?: boolean; to?: string }) {
  return (
    <Link to={to} className={`logo ${inverse ? 'logo--inverse' : ''}`} aria-label="Daniruk Exchange home">
      <img
        className={compact ? 'logo__icon' : 'logo__image'}
        src={compact ? '/assets/daniruk-mark.webp' : '/assets/daniruk-logo.webp'}
        alt=""
        width={compact ? 42 : 154}
        height={compact ? 36 : 84}
      />
    </Link>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  full?: boolean;
};

export function Button({
  variant = 'primary',
  loading = false,
  full = false,
  className = '',
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`button button--${variant} ${full ? 'button--full' : ''} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <LoaderCircle size={18} className="spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = 'primary',
  className = '',
  children,
  ...props
}: LinkProps & { variant?: ButtonProps['variant'] }) {
  return (
    <Link className={`button button--${variant} ${className}`} {...props}>
      {children}
    </Link>
  );
}

export function TextField({
  label,
  error,
  hint,
  className = '',
  type,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string | null;
  hint?: string;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const password = type === 'password';
  const messageId = `${id}-message`;
  return (
    <div className={`field ${error ? 'field--error' : ''} ${className}`}>
      <label htmlFor={id}>{label}</label>
      <div className="field__control">
        <input
          id={id}
          type={password && visible ? 'text' : type}
          aria-invalid={Boolean(error)}
          aria-describedby={error || hint ? messageId : undefined}
          {...props}
        />
        {password && (
          <button
            type="button"
            className="field__action"
            onClick={() => setVisible((value) => !value)}
            aria-label={visible ? 'Hide password' : 'Show password'}
          >
            {visible ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        )}
      </div>
      {(error || hint) && (
        <span id={messageId} className={error ? 'field__error' : 'field__hint'}>
          {error || hint}
        </span>
      )}
    </div>
  );
}

export function SelectField({
  label,
  error,
  hint,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  error?: string | null;
  hint?: string;
  children: ReactNode;
}) {
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div className={`field ${error ? 'field--error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? messageId : undefined}
        {...props}
      >
        {children}
      </select>
      {(error || hint) && (
        <span id={messageId} className={error ? 'field__error' : 'field__hint'}>
          {error || hint}
        </span>
      )}
    </div>
  );
}

export function SecureNote({ children = 'Your information is protected with bank-grade encryption.' }: { children?: ReactNode }) {
  return <div className="secure-note"><LockKeyhole size={17} aria-hidden="true" />{children}</div>;
}

export function StatusBadge({ status }: { status: TransactionStatus }) {
  return <span className={`status status--${status}`}>{status[0].toUpperCase() + status.slice(1)}</span>;
}

export function KycBadge({ status }: { status: KycStatus }) {
  return <span className={`status status--kyc-${status}`}>{status[0].toUpperCase() + status.slice(1)}</span>;
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="page-state" role="status">
      <LoaderCircle className="spin" size={28} aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', message, onRetry }: { title?: string; message: string; onRetry?: () => void }) {
  return (
    <div className="page-state page-state--error" role="alert">
      <h2>{title}</h2>
      <p>{message}</p>
      {onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

export function EmptyState({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return (
    <div className="page-state">
      <span className="page-state__icon"><Gift size={25} aria-hidden="true" /></span>
      <h2>{title}</h2>
      <p>{message}</p>
      {action}
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <header className="page-header">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </header>
  );
}

export function SummaryRow({ label, value }: { label: string; value: ReactNode }) {
  return <div className="summary-row"><span>{label}</span><strong>{value}</strong></div>;
}

export function TransactionRow({ transaction, to }: { transaction: Transaction; to?: string }) {
  const sign = transaction.amountKobo > 0 ? '+' : transaction.amountKobo < 0 ? '−' : '';
  const amount = transaction.currency === 'NGN'
    ? `${sign}${formatNaira(Math.abs(transaction.amountKobo))}`
    : `${sign}${Math.abs(transaction.amountKobo)} ${transaction.currency}`;
  const content = (
    <>
      <span className="transaction-row__icon"><Gift size={20} aria-hidden="true" /></span>
      <span className="transaction-row__main">
        <strong>{transaction.title}</strong>
        <small>{formatRelativeDate(transaction.createdAt)} · {transaction.reference}</small>
      </span>
      <span className="transaction-row__amount">
        <strong className={transaction.amountKobo > 0 ? 'money-in' : ''}>{amount}</strong>
        <StatusBadge status={transaction.status} />
      </span>
    </>
  );
  return to ? <Link to={to} className="transaction-row">{content}</Link> : <div className="transaction-row">{content}</div>;
}

export function Modal({
  title,
  children,
  onClose,
  closeDisabled = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  closeDisabled?: boolean;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  const closeDisabledRef = useRef(closeDisabled);
  const busyPreviousFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    closeDisabledRef.current = closeDisabled;
  }, [closeDisabled]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const panel = panelRef.current;
    const focusable = () => Array.from(panel?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]',
    ) ?? []);
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !closeDisabledRef.current) closeRef.current();
      if (event.key !== 'Tab') return;
      const items = focusable();
      if (!items.length) {
        event.preventDefault();
        panel?.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (!panel?.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', onKeyDown);
      previous?.focus();
    };
  }, []);

  useEffect(() => {
    const panel = panelRef.current;
    if (closeDisabled) {
      busyPreviousFocus.current = document.activeElement as HTMLElement | null;
      panel?.focus();
      return;
    }
    const previous = busyPreviousFocus.current;
    const focusable = panel?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]',
    );
    if (previous && panel?.contains(previous)) previous.focus();
    else focusable?.[0]?.focus();
    busyPreviousFocus.current = null;
  }, [closeDisabled]);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !closeDisabled) onClose();
    }}>
      <div ref={panelRef} className="modal" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <div className="modal__header">
          <h2 id={titleId}>{title}</h2>
          <button className="icon-button" aria-label="Close dialog" onClick={onClose} disabled={closeDisabled}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ArrowLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} className="arrow-link">{children}<ArrowRight size={17} aria-hidden="true" /></Link>;
}
