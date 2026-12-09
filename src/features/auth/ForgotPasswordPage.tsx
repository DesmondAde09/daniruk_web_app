import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { Button, TextField } from '@/components/ui';
import { forgotPassword, resetPassword } from '@/data/auth';
import { AuthLayout } from './AuthLayout';
import { errorMessage, isValidEmail, safeDestination } from './validation';

type RecoveryStage = 'email' | 'reset' | 'success';

export function ForgotPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const destination = safeDestination(searchParams.get('next'));
  const nextQuery = new URLSearchParams({ next: destination }).toString();
  const [stage, setStage] = useState<RecoveryStage>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({ email: '', code: '', password: '' });
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  async function requestCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const emailError = isValidEmail(email) ? '' : 'Enter a valid email address';
    setErrors({ email: emailError, code: '', password: '' });
    setServerError('');
    if (emailError) return;

    setLoading(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      await forgotPassword(normalizedEmail);
      setEmail(normalizedEmail);
      setStage('reset');
    } catch (error) {
      setServerError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  async function submitReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = {
      email: '',
      code: /^\d{6}$/.test(code) ? '' : 'Enter the 6-digit code',
      password: password.length >= 8 ? '' : 'Password must be at least 8 characters',
    };
    setErrors(nextErrors);
    setServerError('');
    if (nextErrors.code || nextErrors.password) return;

    setLoading(true);
    try {
      await resetPassword(email, code, password);
      setStage('success');
    } catch (error) {
      setServerError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  if (stage === 'success') {
    return (
      <AuthLayout
        eyebrow="Recovery complete"
        title="Password reset"
        description="Your password has been reset. You can now log in with your new password."
      >
        <div className="auth-form">
          <span className="auth-success-icon"><CheckCircle2 size={28} aria-hidden="true" /></span>
          <Button full onClick={() => navigate(`/login?${nextQuery}`)}>
            Back to log in
          </Button>
        </div>
      </AuthLayout>
    );
  }

  if (stage === 'reset') {
    return (
      <AuthLayout
        eyebrow="Password recovery"
        title="Choose a new password"
        description={<>Enter the code sent to <strong>{email}</strong> and your new password.</>}
        footer={<p>Remembered your password? <Link to={`/login?${nextQuery}`}>Back to log in</Link></p>}
      >
        <form
          className="auth-form"
          aria-label="Reset password"
          onSubmit={(event) => void submitReset(event)}
          noValidate
        >
          {serverError && <div className="form-error" role="alert">{serverError}</div>}
          <TextField
            className="auth-code-input"
            label="6-digit code"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
            error={errors.code}
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="one-time-code"
            placeholder="6-digit code"
            maxLength={6}
          />
          <TextField
            label="New password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={errors.password}
            autoComplete="new-password"
            placeholder="Minimum 8 characters"
          />
          <Button type="submit" loading={loading} full>Reset password</Button>
          <Button
            type="button"
            variant="ghost"
            full
            onClick={() => {
              setStage('email');
              setCode('');
              setPassword('');
              setServerError('');
            }}
          >
            Use a different email
          </Button>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      eyebrow="Password recovery"
      title="Reset your password"
      description="Enter your account email and we’ll send you a 6-digit reset code."
      footer={<p>Remembered your password? <Link to={`/login?${nextQuery}`}>Back to log in</Link></p>}
    >
      <form
        className="auth-form"
        aria-label="Forgot password"
        onSubmit={(event) => void requestCode(event)}
        noValidate
      >
        {serverError && <div className="form-error" role="alert">{serverError}</div>}
        <TextField
          label="Email address"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
          autoComplete="email"
          placeholder="you@example.com"
        />
        <Button type="submit" loading={loading} full>Send reset code</Button>
      </form>
    </AuthLayout>
  );
}
