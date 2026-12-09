'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactElement } from 'react';

import { getAuthErrors, useLogin, useSignup, type AuthErrors, type AuthField } from '@/app/_features/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type AuthFormProps = Readonly<{ mode: 'login' | 'signup' }>;
type Field = Readonly<{
  name: AuthField;
  label: string;
  type: 'text' | 'email' | 'password';
  autoComplete: string;
  maxLength?: number;
}>;

export const AuthForm = ({ mode }: AuthFormProps): ReactElement => {
  const router: ReturnType<typeof useRouter> = useRouter();
  const signup: boolean = mode === 'signup';
  const title: string = signup ? '회원가입' : '로그인';
  const switchLabel: string = signup ? '로그인' : '회원가입';
  const login: ReturnType<typeof useLogin> = useLogin();
  const registration: ReturnType<typeof useSignup> = useSignup();
  const mutation: typeof login | typeof registration = signup ? registration : login;
  const busy: boolean = mutation.isPending || mutation.isSuccess;
  const resetMutation: () => void = mutation.reset;
  const formId: string = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const submitting = useRef<boolean>(false);
  const [errors, setErrors] = useState<AuthErrors>({});
  const fields: readonly Field[] = [
    ...(signup ? [{
      name: 'nickname', label: '닉네임', type: 'text', autoComplete: 'nickname', maxLength: 255,
    } as const] : []),
    {
      name: 'email', label: '이메일', type: 'email',
      autoComplete: signup ? 'email' : 'username', maxLength: signup ? 254 : undefined,
    },
    {
      name: 'password', label: '비밀번호', type: 'password',
      autoComplete: signup ? 'new-password' : 'current-password',
    },
  ];

  useLayoutEffect(() => {
    const form: HTMLFormElement | null = formRef.current;
    return () => {
      form?.reset();
      resetMutation();
      submitting.current = false;
      setErrors({});
    };
  }, [resetMutation]);

  const clearError = (field: AuthField): void => {
    setErrors((current: AuthErrors): AuthErrors => {
      if (!current[field] && !current.form) return current;
      return { ...current, [field]: undefined, form: undefined };
    });
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (submitting.current || busy) return;

    const form: HTMLFormElement = event.currentTarget;
    const values: FormData = new FormData(form);
    const email: string = String(values.get('email') ?? '').trim();
    const password: string = String(values.get('password') ?? '');
    submitting.current = true;
    setErrors({});

    const onError = (error: Error): void => {
      submitting.current = false;
      setErrors(getAuthErrors(error));
    };

    if (signup) {
      const nickname: string = String(values.get('nickname') ?? '').trim();
      registration.mutate({ email, password, nickname }, {
        onError,
        onSuccess: () => {
          form.reset();
          router.replace('/login');
        },
      });
      return;
    }
    login.mutate({ email, password }, { onError, onSuccess: () => form.reset() });
  };

  return (
    <main className='mx-auto w-full max-w-md flex-1 px-4 py-10 sm:py-16'>
      <section className='overflow-hidden rounded-2xl border border-primary/20 bg-card shadow-xl shadow-chrome/40'>
        <header className='border-b border-border px-6 py-5 sm:px-8'>
          <h1 className='font-display text-2xl tracking-tight'>{title}</h1>
        </header>
        <form ref={formRef} className='px-6 py-6 sm:px-8' onSubmit={submit} method='post'>
          <fieldset disabled={busy} className='min-w-0 space-y-4'>
            {fields.map(({ name, label, type, autoComplete, maxLength }: Field): ReactElement => {
              const inputId: string = `${formId}-${name}`;
              const errorId: string = `${inputId}-error`;
              const error: string | undefined = errors[name];
              return (
                <div key={name}>
                  <Label htmlFor={inputId} className='mb-1.5 block text-[13px] font-medium text-muted-foreground'>
                    {label}
                  </Label>
                  <Input
                    id={inputId}
                    name={name}
                    type={type}
                    autoComplete={autoComplete}
                    maxLength={maxLength}
                    required
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                    onInput={() => clearError(name)}
                    className='h-11 rounded-lg bg-background px-3 py-2 text-sm'
                  />
                  {error && (
                    <p id={errorId} role='alert' className='mt-1.5 text-[13px] text-destructive'>
                      {error}
                    </p>
                  )}
                </div>
              );
            })}
            {errors.form && (
              <p role='alert' className='rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive'>
                {errors.form}
              </p>
            )}
            <Button
              type='submit'
              disabled={busy}
              className='w-full rounded-lg border-[#b49af8] bg-[#b49af8] font-sans text-sm font-semibold hover:border-primary-hover hover:bg-primary-hover'
            >
              {busy ? (signup ? '가입 중…' : '로그인 중…') : title}
            </Button>
          </fieldset>
        </form>
        <footer className='flex flex-wrap items-center justify-between gap-2 border-t border-border bg-chrome/40 px-6 py-4 text-sm sm:px-8'>
          <p className='text-muted-foreground'>{signup ? '이미 계정이 있으신가요?' : '처음이신가요?'}</p>
          {busy ? (
            <span aria-disabled='true' className='font-semibold text-muted-foreground/60'>{switchLabel}</span>
          ) : (
            <Link href={signup ? '/login' : '/signup'} className='font-semibold text-primary hover:text-primary-hover hover:underline'>
              {switchLabel}
            </Link>
          )}
        </footer>
      </section>
    </main>
  );
};
