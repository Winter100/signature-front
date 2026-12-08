'use client';

import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { apiClient } from '@/lib/api-client';
import { useAuthSession, type AuthSession } from '@/app/_features/providers/auth-provider';

type LoginInput = Readonly<{ email: string; password: string }>;
type SignupInput = LoginInput & Readonly<{ nickname: string }>;
type SignupResult = Readonly<{ memberId: number }>;
type AuthProblem = Readonly<{ detail?: string }>;

const signup = async (input: SignupInput): Promise<SignupResult> => {
  const { data } = await apiClient.post<SignupResult>('/api/v1/auth/register', input);
  return data;
};

export const useSignup = (): UseMutationResult<SignupResult, Error, SignupInput> =>
  useMutation({ mutationFn: signup, gcTime: 0 });

export const useLogin = (): UseMutationResult<void, Error, LoginInput> => {
  const { signIn } = useAuthSession();
  return useMutation({
    mutationFn: async (input: LoginInput): Promise<void> => {
      await signIn(async () => {
        const { data } = await apiClient.post<AuthSession>('/api/v1/auth/login', input, {
          withCredentials: true,
        });
        if (!data?.accessToken || !data.simpleMember) throw new Error('Invalid login response');
        return data;
      });
    },
    gcTime: 0,
  });
};

export const getAuthErrorMessage = (error: Error): string => {
  if (isAxiosError<AuthProblem>(error)) {
    const detail: string | undefined = error.response?.data?.detail;
    if (typeof detail === 'string' && detail.trim()) return detail;
    if (!error.response) return '서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.';
  }
  return '요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.';
};
