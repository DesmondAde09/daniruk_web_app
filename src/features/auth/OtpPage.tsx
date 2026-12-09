import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, TextField } from '@/components/ui';
import { resendOtp } from '@/data/auth';
import { useAuth } from './AuthProvider';
import { AuthLayout } from './AuthLayout';
import { errorMessage, safeDestination } from './validation';

export function OtpPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { verifyOtp } = useAuth();
  const email = (searchParams.get('email') ?? '').trim().toLowerCase();
  const destination = safeDestination(searchParams.get('next'));
  const nextQuery = new URLSearchParams({ next: destination }).toString();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [serverError, setServerError] = useState('');
  const [notice, setNotice] = useState('');
  const verifying = useRef(false);

  async function verifyCode(value: string) {
    if (verifying.current || value.length !== 6) return;
    verifying.current = true;
    setLoading(true);
    setServerError('');
    try {
      await verifyOtp(email, value);
      navigate(destination);
    } catch (error) {
      setServerError(errorMessage(error));
    } finally {
      verifying.current = false;
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void verifyCode(code);
  }

  async function handleResend() {
    setResending(true);
    setServerError('');
    setNotice('');
    try {
      await resendOtp(email);
      setNotice('A new code has been sent');
    } catch (error) {
      setServerError(errorMessage(error));
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Verify your email"
      title="Check your email"
      description={<>Enter the 6-digit code sent to <strong>{email}</strong>.</>}
      footer={<p>Need to start over? <Link to={`/signup?${nextQuery}`}>Back to sign up</Link></p>}
    >
      <form className="auth-form" aria-label="Verify email" onSubmit={handleSubmit}>
        {serverError && <div className="form-error" role="alert">{serverError}</div>}
        <TextField
          className="auth-code-input"
          label="6-digit code"
          value={code}
          onChange={(event) => {
            const value = event.target.value.replace(/\D/g, '').slice(0, 6);
            setCode(value);
            setServerError('');
            if (value.length === 6) void verifyCode(value);
          }}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="one-time-code"
          placeholder="6-digit code"
          maxLength={6}
          disabled={loading}
        />
        <Button type="submit" loading={loading} disabled={code.length !== 6} full>
          Verify code
        </Button>
        <Button
          type="button"
          variant="ghost"
          loading={resending}
          disabled={loading}
          onClick={() => void handleResend()}
          full
        >
          Resend code
        </Button>
        {notice && <p className="auth-notice" role="status">{notice}</p>}
      </form>
    </AuthLayout>
  );
}
