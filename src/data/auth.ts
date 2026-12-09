import { apiFetch } from '@/lib/api';
import { getAuthToken, setAuthToken } from '@/lib/session';
import type { User } from '@/data/types';

interface AuthResponse {
  user: User;
  token: string;
}

export async function signIn(email: string, password: string): Promise<User> {
  const result = await apiFetch<AuthResponse>('/auth/login', {
    method: 'POST',
    auth: false,
    body: { email: email.trim().toLowerCase(), password },
  });
  setAuthToken(result.token);
  return result.user;
}

export async function signUp(
  fullName: string,
  email: string,
  password: string,
  referralCode?: string,
): Promise<User> {
  const result = await apiFetch<{ user: User }>('/auth/signup', {
    method: 'POST',
    auth: false,
    body: {
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      password,
      ...(referralCode?.trim() ? { referralCode: referralCode.trim() } : {}),
    },
  });
  return result.user;
}

export async function verifyOtp(email: string, code: string): Promise<User> {
  const result = await apiFetch<AuthResponse>('/auth/verify-otp', {
    method: 'POST',
    auth: false,
    body: { email: email.trim().toLowerCase(), code: code.trim() },
  });
  setAuthToken(result.token);
  return result.user;
}

export async function resendOtp(email: string): Promise<void> {
  await apiFetch<null>('/auth/resend-otp', {
    method: 'POST',
    auth: false,
    body: { email: email.trim().toLowerCase() },
  });
}

export async function forgotPassword(email: string): Promise<void> {
  await apiFetch<null>('/auth/forgot-password', {
    method: 'POST',
    auth: false,
    body: { email: email.trim().toLowerCase() },
  });
}

export async function resetPassword(email: string, code: string, password: string): Promise<void> {
  await apiFetch<null>('/auth/reset-password', {
    method: 'POST',
    auth: false,
    body: { email: email.trim().toLowerCase(), code: code.trim(), password },
  });
}

export async function signOut(): Promise<void> {
  try {
    await apiFetch<null>('/auth/logout', { method: 'POST' });
  } finally {
    setAuthToken(null);
  }
}

export async function getSession(): Promise<User | null> {
  if (!getAuthToken()) return null;
  const result = await apiFetch<{ user: User }>('/auth/me');
  return result.user;
}
