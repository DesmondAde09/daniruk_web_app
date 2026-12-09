import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, TextField } from '@/components/ui';
import { useAuth } from './AuthProvider';
import { AuthLayout } from './AuthLayout';
import { errorMessage, isValidEmail, safeDestination } from './validation';

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const destination = safeDestination(searchParams.get('next'));
  const nextQuery = new URLSearchParams({ next: destination }).toString();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({ email: '', password: '' });
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = {
      email: isValidEmail(email) ? '' : 'Enter a valid email address',
      password: password ? '' : 'Password is required',
    };
    setErrors(nextErrors);
    setServerError('');
    if (Object.values(nextErrors).some(Boolean)) return;

    setLoading(true);
    try {
      await login(email, password);
      navigate(destination);
    } catch (error) {
      setServerError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title="Good to see you again"
      description="Log in to your Daniruk account."
      footer={<p>New to Daniruk? <Link to={`/signup?${nextQuery}`}>Create an account</Link></p>}
    >
      <form
        className="auth-form"
        aria-label="Log in"
        data-destination={destination}
        onSubmit={(event) => void handleSubmit(event)}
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
        <TextField
          label="Password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
          autoComplete="current-password"
          placeholder="Your password"
        />
        <div className="auth-form__meta">
          <Link to={`/forgot-password?${nextQuery}`}>Forgot password?</Link>
        </div>
        <Button type="submit" loading={loading} full>Log in securely</Button>
      </form>
    </AuthLayout>
  );
}
