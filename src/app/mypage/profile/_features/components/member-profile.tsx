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
        <Card aria-hidden='true' className='flex items-center gap-4 motion-safe:animate-pulse'>
          <div className='size-16 shrink-0 rounded-full bg-muted' />
          <div className='h-4 w-28 rounded bg-muted' />
        </Card>
        <Card aria-hidden='true' className='divide-y divide-border p-0 motion-safe:animate-pulse sm:p-0'>
          {['email', 'created', 'updated'].map((field) => (
            <div key={field} className='grid gap-2 px-4 py-4 sm:grid-cols-[8rem_minmax(0,1fr)] sm:px-5'>
              <div className='h-4 w-16 rounded bg-muted' />
              <div className='h-4 w-full max-w-48 rounded bg-muted' />
            </div>
          ))}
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
      <Card className='gap-0 overflow-hidden p-0 sm:p-0'>
        <dl className='divide-y divide-border'>
          {rows.map(({ label, icon: Icon, value }) => (
            <div
              key={label}
              className='grid gap-2 px-4 py-4 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center sm:px-5'
            >
              <dt className='flex items-center gap-2 text-sm text-muted-foreground'>
                <Icon aria-hidden='true' className='size-4 text-primary' />
                {label}
              </dt>
              <dd className='wrap-anywhere text-sm font-bold'>{value}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  );
};
