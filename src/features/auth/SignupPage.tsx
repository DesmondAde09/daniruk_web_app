import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, TextField } from '@/components/ui';
import { signUp } from '@/data/auth';
import { AuthLayout } from './AuthLayout';
import { errorMessage, isValidEmail, safeDestination } from './validation';

export function SignupPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const destination = safeDestination(searchParams.get('next'));
  const nextQuery = new URLSearchParams({ next: destination }).toString();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState(searchParams.get('ref')?.trim() ?? '');
  const [errors, setErrors] = useState({ fullName: '', email: '', password: '' });
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = {
      fullName: fullName.trim().split(/\s+/).length >= 2 ? '' : 'Enter your first and last name',
      email: isValidEmail(email) ? '' : 'Enter a valid email address',
      password: password.length >= 8 ? '' : 'Password must be at least 8 characters',
    };
    setErrors(nextErrors);
    setServerError('');
    if (Object.values(nextErrors).some(Boolean)) return;

    setLoading(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      await signUp(fullName, normalizedEmail, password, referralCode);
      const query = new URLSearchParams({ email: normalizedEmail, next: destination });
      navigate(`/otp?${query.toString()}`);
    } catch (error) {
      setServerError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Join Daniruk"
      title="Create your account"
      description="A few details and you’re ready to get started."
      footer={<p>Already have an account? <Link to={`/login?${nextQuery}`}>Log in</Link></p>}
    >
      <form
        className="auth-form"
        aria-label="Sign up"
        data-destination={destination}
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
      >
        {serverError && <div className="form-error" role="alert">{serverError}</div>}
        <TextField
          label="Full name"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          error={errors.fullName}
          autoComplete="name"
          placeholder="First and last name"
        />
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
          autoComplete="new-password"
          placeholder="Minimum 8 characters"
        />
        <TextField
          label="Referral code (optional)"
          value={referralCode}
          onChange={(event) => setReferralCode(event.target.value)}
          placeholder="Enter a friend's code"
        />
        <Button type="submit" loading={loading} full>Create account</Button>
      </form>
    </AuthLayout>
  );
}
