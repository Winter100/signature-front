'use client';

import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { apiClient } from '@/lib/api-client';
import { useAuthSession, type AuthSession } from '@/app/_features/providers/auth-provider';

type LoginInput = Readonly<{ email: string; password: string }>;
type SignupInput = LoginInput & Readonly<{ nickname: string }>;
type SignupResult = Readonly<{ memberId: number }>;
export type AuthField = keyof SignupInput;
export type AuthErrors = Partial<Record<AuthField | 'form', string>>;
type AuthProblem = Readonly<{ code?: unknown; errors?: unknown }>;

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

export const getAuthErrors = (error: Error): AuthErrors => {
  if (isAxiosError<AuthProblem>(error)) {
    if (!error.response) return { form: '서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.' };

    const problem: AuthProblem | undefined = error.response.data;
    if (problem?.code === 'INVALID_CREDENTIALS') {
      return { form: '이메일 또는 비밀번호를 확인해 주세요.' };
    }
    if (problem?.code === 'MEMBER_ALREADY_EXISTS') {
      return { email: '이미 사용 중인 이메일입니다.' };
    }
    if (problem?.code === 'VALIDATION_FAILED' && Array.isArray(problem.errors)) {
      const errors: AuthErrors = {};
      for (const violation of problem.errors as unknown[]) {
        if (typeof violation !== 'object' || violation === null) continue;
        if (!('field' in violation) || !('message' in violation)) continue;
        const { field, message } = violation;
        if ((field === 'email' || field === 'password' || field === 'nickname') &&
            typeof message === 'string' && message.trim()) {
          errors[field] ??= message;
        }
      }
      if (Object.keys(errors).length > 0) return errors;
      return { form: '입력한 정보를 확인해 주세요.' };
    }
  }
  return { form: '요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.' };
};
