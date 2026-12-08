'use client';

import {
  createContext, useCallback, useContext, useEffect, useRef, useState,
  type ReactElement, type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

export type SimpleMember = Readonly<{
  id: number;
  nickname: string;
  profileImage: string | null;
  role: 'ADMIN' | 'USER' | 'CREATOR';
  createdAt: string;
  allowSign: boolean;
}>;

export type AuthSession = Readonly<{
  accessToken: string;
  expiresIn: number;
  simpleMember: SimpleMember;
}>;

type RefreshResult = Omit<AuthSession, 'simpleMember'> & Readonly<{ simpleMember?: SimpleMember }>;

type AuthContextValue = Readonly<{
  session: AuthSession | null | undefined;
  signIn: (load: () => Promise<AuthSession>) => Promise<void>;
  signOut: () => void;
  renewSession: (expected: AuthSession) => Promise<AuthSession | null>;
  updateMember: (expected: AuthSession, member: SimpleMember) => void;
}>;

const AuthContext = createContext<AuthContextValue | null>(null);
export const memberQueryKey: readonly ['member'] = ['member'];
export const activitySummaryQueryKey = [...memberQueryKey, 'activity-summary'] as const;

const restoreSession = async (): Promise<AuthSession | null> => {
  try {
    const { data } = await apiClient.post<RefreshResult>('/api/v1/auth/refresh', {}, {
      withCredentials: true,
      timeout: 10_000,
    });
    if (!data?.accessToken) return null;
    if (data.simpleMember) return { ...data, simpleMember: data.simpleMember };

    const { data: member } = await apiClient.get<SimpleMember>('/api/v1/member/simple', {
      // The rewrite maps this legacy fallback to Spring's /simple, outside its CORS mappings.
      baseURL: '',
      headers: { Authorization: `Bearer ${data.accessToken}`, 'Cache-Control': 'no-store' },
      timeout: 10_000,
    });
    return typeof member?.nickname === 'string' ? { ...data, simpleMember: member } : null;
  } catch {
    return null;
  }
};

const clearRefreshCookie = async (): Promise<void> => {
  try {
    await apiClient.post('/api/v1/auth/refresh/logout', {}, { withCredentials: true, timeout: 5_000 });
  } catch {
    // The local session is already closed.
  }
};

export const AuthProvider = ({ children }: Readonly<{ children: ReactNode }>): ReactElement => {
  const [session, setSession] = useState<AuthSession | null>();
  const current = useRef<AuthSession | null | undefined>(undefined);
  const sessionHistory = useRef(new WeakSet<AuthSession>());
  const restoration = useRef<Promise<AuthSession | null> | null>(null);
  const renewal = useRef<Readonly<{
    history: WeakSet<AuthSession>;
    request: Promise<AuthSession | null>;
  }> | null>(null);
  const cookieCleanup = useRef<Promise<void> | null>(null);
  const queryClient = useQueryClient();

  const publish = useCallback((next: AuthSession | null): void => {
    if (next) sessionHistory.current.add(next);
    current.current = next;
    setSession(next);
  }, []);

  useEffect(() => {
    let active: boolean = true;
    const request: Promise<AuthSession | null> = restoration.current ??= restoreSession();
    void request.then((restored: AuthSession | null): void => {
      if (active && current.current === undefined) publish(restored);
    });
    return () => {
      active = false;
    };
  }, [publish]);

  const signIn = async (load: () => Promise<AuthSession>): Promise<void> => {
    sessionHistory.current = new WeakSet<AuthSession>();
    await cookieCleanup.current;
    const signedIn: AuthSession = await load();
    publish(signedIn);
  };

  const signOut = (): void => {
    if (!current.current) return;
    sessionHistory.current = new WeakSet<AuthSession>();
    publish(null);
    void queryClient.cancelQueries({ queryKey: memberQueryKey });
    queryClient.removeQueries({ queryKey: memberQueryKey });
    cookieCleanup.current = clearRefreshCookie();
  };

  const renewSession = async (expected: AuthSession): Promise<AuthSession | null> => {
    const history: WeakSet<AuthSession> = sessionHistory.current;
    const active: AuthSession | null | undefined = current.current;
    if (!active || !history.has(expected)) return null;
    if (active.accessToken !== expected.accessToken) return active;
    if (renewal.current?.history === history) return renewal.current.request;

    const request: Promise<AuthSession | null> = restoreSession().then((restored) => {
      if (sessionHistory.current !== history) return null;
      if (restored?.simpleMember.id === active.simpleMember.id) {
        publish(restored);
        return restored;
      }

      signOut();
      return null;
    }).finally(() => {
      if (renewal.current?.request === request) renewal.current = null;
    });
    renewal.current = { history, request };
    return request;
  };

  const updateMember = (expected: AuthSession, member: SimpleMember): void => {
    const active: AuthSession | null | undefined = current.current;
    if (active && sessionHistory.current.has(expected)) publish({ ...active, simpleMember: member });
  };

  return (
    <AuthContext.Provider value={{ session, signIn, signOut, renewSession, updateMember }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuthSession = (): AuthContextValue => {
  const context: AuthContextValue | null = useContext(AuthContext);
  if (!context) throw new Error('useAuthSession requires AuthProvider');
  return context;
};
