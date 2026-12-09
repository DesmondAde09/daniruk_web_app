import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  getSession,
  signIn,
  signOut,
  verifyOtp as verifyOtpRequest,
} from '@/data/auth';
import type { User } from '@/data/types';

export type AuthStatus = 'loading' | 'signedIn' | 'signedOut';

interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  verifyOtp: (email: string, code: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    let active = true;
    getSession()
      .then((existingUser) => {
        if (!active) return;
        setUser(existingUser);
        setStatus(existingUser ? 'signedIn' : 'signedOut');
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setStatus('signedOut');
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setStatus('signedOut');
    };
    window.addEventListener('daniruk:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('daniruk:unauthorized', handleUnauthorized);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const signedInUser = await signIn(email, password);
    setUser(signedInUser);
    setStatus('signedIn');
  }, []);

  const logout = useCallback(async () => {
    try {
      await signOut();
    } finally {
      setUser(null);
      setStatus('signedOut');
    }
  }, []);

  const verifyOtp = useCallback(async (email: string, code: string) => {
    const verifiedUser = await verifyOtpRequest(email, code);
    setUser(verifiedUser);
    setStatus('signedIn');
  }, []);

  const value = useMemo(
    () => ({ status, user, login, logout, verifyOtp }),
    [status, user, login, logout, verifyOtp],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
