'use client';

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { FormEvent, ReactElement } from 'react';

import { getAuthErrorMessage, useLogin, useSignup } from '@/app/_features/hooks/useAuth';

type AuthFormProps = Readonly<{ mode: 'login' | 'signup' }>;

export const AuthForm = ({ mode }: AuthFormProps): ReactElement => {
  const router: ReturnType<typeof useRouter> = useRouter();
  const signup: boolean = mode === 'signup';
  const title: string = signup ? '회원가입' : '로그인';
  const login = useLogin();
  const registration = useSignup();
  const mutation = signup ? registration : login;

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (mutation.isPending) return;

    const form: HTMLFormElement = event.currentTarget;
    const values: FormData = new FormData(form);
    const email: string = String(values.get('email') ?? '').trim();
    const password: string = String(values.get('password') ?? '');
    const clearPassword = (): void => {
      const input: HTMLInputElement | null = form.querySelector('#password');
      if (input) input.value = '';
    };

    if (signup) {
      const nickname: string = String(values.get('nickname') ?? '').trim();
      registration.mutate({ email, password, nickname }, {
        onSuccess: () => {
          clearPassword();
          router.replace('/login');
        },
      });
      return;
    }
    login.mutate({ email, password }, { onSuccess: clearPassword });
  };

  return (
    <main className='mx-auto w-full max-w-md flex-1 px-4 py-12 sm:py-20'>
      <Card>
        <h1 className='text-2xl font-display font-normal tracking-tight'>{title}</h1>
        <form
          className='mt-6 space-y-4'
          onSubmit={submit}
          onInput={() => {
            if (!mutation.isPending) mutation.reset();
          }}
          method='post'
        >
          {signup && (
            <div>
              <Label htmlFor='nickname' className='mb-2 block font-bold'>
                닉네임
              </Label>
              <Input
                id='nickname'
                name='nickname'
                maxLength={255}
                autoComplete='nickname'
                required
              />
            </div>
          )}
          <div>
            <Label htmlFor='email' className='mb-2 block font-bold'>
              이메일
            </Label>
            <Input
              id='email'
              name='email'
              maxLength={signup ? 254 : undefined}
              type='email'
              autoComplete={signup ? 'email' : 'username'}
              required
            />
          </div>
          <div>
            <Label htmlFor='password' className='mb-2 block font-bold'>
              비밀번호
            </Label>
            <Input
              id='password'
              name='password'
              type='password'
              autoComplete={signup ? 'new-password' : 'current-password'}
              required
            />
          </div>
          <Button type='submit' disabled={mutation.isPending} className="w-full">
            {mutation.isPending ? '처리 중…' : title}
          </Button>
          {mutation.error && (
            <p role='alert' className='text-sm text-destructive'>{getAuthErrorMessage(mutation.error)}</p>
          )}
          {!signup && login.isSuccess && (
            <p role='status' className='text-sm text-primary'>
              로그인되었습니다.
            </p>
          )}
        </form>
        <p className='mt-5 text-sm text-muted-foreground'>
          {signup ? '이미 계정이 있으신가요?' : '처음이신가요?'}{' '}
          <Link
            href={signup ? '/login' : '/signup'}
            className='font-bold text-primary hover:underline'
          >
            {signup ? '로그인' : '회원가입'}
          </Link>
        </p>
      </Card>
    </main>
  );
};
