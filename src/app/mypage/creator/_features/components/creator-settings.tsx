'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent, type ReactElement } from 'react';
import { useMemberRequest } from '@/app/_features/hooks/member-request';
import {
  memberQueryKey,
  useAuthSession,
} from '@/app/_features/providers/auth-provider';
import { creatorDirectoryKey } from '@/app/request/_features/creator-directory';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { CreatorPlatformSettings } from './creator-platform-settings';

const SignReception = ({
  allowSign,
}: Readonly<{ allowSign: boolean }>): ReactElement => {
  const { updateMember } = useAuthSession();
  const memberRequest = useMemberRequest();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<boolean | null>(null);
  const checked: boolean = draft ?? allowSign;
  const changed: boolean = checked !== allowSign;

  const save = useMutation({
    mutationFn: async (apply: boolean): Promise<void> => {
      const { session } = await memberRequest<void>({
        method: 'POST',
        url: '/api/v1/member/creator/sign',
        data: { apply },
      });
      updateMember(session, { ...session.simpleMember, allowSign: apply });
      void queryClient.invalidateQueries({
        queryKey: [...memberQueryKey, 'profile', session.simpleMember.id],
      });
      void queryClient.invalidateQueries({ queryKey: creatorDirectoryKey });
    },
    onSuccess: () => setDraft(null),
  });

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (changed && !save.isPending) save.mutate(checked);
  };

  return (
    <form
      onSubmit={submit}
      aria-label='사인 요청 수신 설정'
      className='min-w-0 space-y-3'
    >
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='flex flex-wrap items-center gap-x-4 gap-y-2'>
          <Label
            htmlFor='creator-allow-sign'
            className='w-16 shrink-0 font-display text-sm'
          >
            요청 수신
          </Label>
          <div className='flex items-center gap-2'>
            <Switch
              id='creator-allow-sign'
              checked={checked}
              disabled={save.isPending}
              onCheckedChange={(value: boolean) => {
                save.reset();
                setDraft(value);
              }}
            />
            <span
              aria-hidden='true'
              className='w-8 text-xs text-muted-foreground'
            >
              {checked ? '켜짐' : '꺼짐'}
            </span>
          </div>
        </div>
        <Button
          type='submit'
          size='sm'
          variant='outline'
          className='ml-auto border-primary/30 bg-primary/15 text-primary hover:bg-primary/25 hover:text-primary'
          disabled={!changed || save.isPending}
        >
          {save.isPending ? '저장 중…' : '저장'}
        </Button>
      </div>
      {save.isError && (
        <p role='alert' className='text-sm text-destructive'>
          수신 설정을 저장하지 못했습니다. 다시 시도해 주세요.
        </p>
      )}
    </form>
  );
};

export const CreatorSettings = (): ReactElement | null => {
  const { session } = useAuthSession();
  if (session?.simpleMember.role !== 'CREATOR') return null;

  return (
    <div key={session.simpleMember.id} className='grid gap-3'>
      <Card className='rounded-xl bg-background'>
        <SignReception allowSign={session.simpleMember.allowSign} />
      </Card>
      <Card className='rounded-xl bg-background'>
        <CreatorPlatformSettings memberId={session.simpleMember.id} />
      </Card>
    </div>
  );
};
