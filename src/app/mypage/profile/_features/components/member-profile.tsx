'use client';

import { useQuery } from '@tanstack/react-query';
import { CalendarDays, Clock3, Mail } from 'lucide-react';
import type { ReactElement } from 'react';
import { useMemberRequest } from '@/app/_features/hooks/member-request';
import {
  memberQueryKey,
  useAuthSession,
} from '@/app/_features/providers/auth-provider';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ProfileEditor } from './profile-editor';

type AccountDetails = Readonly<{
  email: string;
  profileImage: string | null;
  createdAt: string;
  updatedAt: string | null;
}>;

const dateFormat = new Intl.DateTimeFormat('ko-KR', {
  dateStyle: 'long',
  timeZone: 'Asia/Seoul',
});

const AccountDate = ({
  value,
}: Readonly<{ value: string | null }>): ReactElement => {
  const date: Date | null = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? (
    <time dateTime={value ?? undefined}>{dateFormat.format(date)}</time>
  ) : (
    <>—</>
  );
};

export const MemberProfile = (): ReactElement => {
  const { session } = useAuthSession();
  const memberRequest = useMemberRequest();
  const account = useQuery({
    queryKey: [...memberQueryKey, 'profile', session?.simpleMember.id],
    enabled: Boolean(session),
    staleTime: Infinity,
    gcTime: Infinity,
    queryFn: async ({ signal }): Promise<AccountDetails> => {
      const { data } = await memberRequest<AccountDetails>({
        method: 'GET',
        url: '/api/v1/member/profile',
        signal,
      });
      return data;
    },
  });

  if (!session || account.isPending) {
    return (
      <div role='status' className='space-y-4'>
        <span className='sr-only'>내 정보를 불러오는 중입니다.</span>
        <Card aria-hidden='true' className='flex items-center gap-4 bg-primary/5 p-4 motion-safe:animate-pulse sm:p-5'>
          <div className='size-16 shrink-0 rounded-full bg-muted' />
          <div className='h-4 w-28 rounded bg-muted' />
        </Card>
        <Card aria-hidden='true' className='space-y-3 bg-background p-4 motion-safe:animate-pulse sm:p-5'>
          <div className='h-4 w-20 rounded bg-muted' />
          <div className='grid gap-2 lg:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))]'>
            {['email', 'created', 'updated'].map((field) => (
              <div key={field} className='h-14 rounded-lg bg-muted' />
            ))}
          </div>
        </Card>
      </div>
    );
  }
  if (!account.data) {
    return (
      <Card className='items-start'>
        <p role='alert' className='text-sm'>
          내 정보를 불러오지 못했습니다.
        </p>
        <Button
          type='button'
          variant='outline'
          onClick={() => void account.refetch()}
        >
          다시 시도
        </Button>
      </Card>
    );
  }

  const rows = [
    { label: '이메일', icon: Mail, value: account.data.email },
    {
      label: '가입일',
      icon: CalendarDays,
      value: <AccountDate value={account.data.createdAt} />,
    },
    {
      label: '수정일',
      icon: Clock3,
      value: <AccountDate value={account.data.updatedAt} />,
    },
  ];

  return (
    <div className='space-y-4'>
      <ProfileEditor key={session.simpleMember.id} member={session.simpleMember} />
      <Card asChild className='bg-background p-4 sm:p-5'>
        <section aria-labelledby='account-details-title'>
          <h3 id='account-details-title' className='mb-3 text-sm font-semibold'>계정 정보</h3>
          <dl className='grid gap-2 lg:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))]'>
            {rows.map(({ label, icon: Icon, value }) => (
              <div key={label} className='min-w-0 rounded-xl border border-border bg-card px-3 py-2.5'>
                <dt className='flex items-center gap-2 text-xs text-muted-foreground'>
                  <Icon aria-hidden='true' className='size-3.5 shrink-0 text-primary' />
                  {label}
                </dt>
                <dd className='mt-1.5 wrap-anywhere text-sm font-medium'>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </Card>
    </div>
  );
};
