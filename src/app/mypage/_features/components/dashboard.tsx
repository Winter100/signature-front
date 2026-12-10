'use client';

import { useQuery } from '@tanstack/react-query';
import { FilePlus, FileX, Gift, Inbox, PackageOpen, PenLine, Send, Star, Trash2, UserRound, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { useMemberRequest } from '@/app/_features/hooks/member-request';
import { activitySummaryQueryKey, useAuthSession } from '@/app/_features/providers/auth-provider';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

type ActivityType =
  | 'REQUEST_SENT' | 'SIGNATURE_RECEIVED' | 'REQUEST_RECEIVED' | 'GIFT_SENT'
  | 'APPLICATION_SUBMITTED' | 'APPLICATION_REJECTED' | 'PROFILE_UPDATED'
  | 'PERSONAL_SIGNATURE_SAVED' | 'PERSONAL_SIGNATURE_SAVED_AS_REPRESENTATIVE'
  | 'PERSONAL_SIGNATURE_UPDATED' | 'PERSONAL_SIGNATURE_DELETED' | 'REPRESENTATIVE_SIGNATURE_SET';

type RecentActivity = Readonly<{
  type: ActivityType;
  id: number;
  counterpartName: string | null;
  occurredAt: string;
}>;

type ActivitySummary = Readonly<{
  signRequestCount: number;
  savedSignCount: number;
  receivedSignRequestCount: number;
  recentActivities?: readonly RecentActivity[];
}>;

const signatureSelection = '/mypage/signature-selection';
const creatorApplication = '/mypage/creator-application';
const activityRows: Readonly<Record<ActivityType, Readonly<{
  href: string;
  icon: LucideIcon;
  iconColor: string;
}> & (Readonly<{ description: string }> | Readonly<{ description: (name: string) => string; fallback: string }>)>> = {
  REQUEST_SENT: {
    href: '/mypage/sent-requests',
    fallback: '탈퇴한 크리에이터',
    icon: Send,
    iconColor: 'bg-sky-400/12 text-sky-300',
    description: (name) => `${name}에게 사인을 요청했어요`,
  },
  SIGNATURE_RECEIVED: {
    href: '/mypage/signatures',
    fallback: '탈퇴한 크리에이터',
    icon: PackageOpen,
    iconColor: 'bg-amber-400/12 text-amber-300',
    description: (name) => `${name}에게 사인을 받았어요`,
  },
  REQUEST_RECEIVED: {
    href: '/mypage/received-requests',
    fallback: '탈퇴한 팬',
    icon: Inbox,
    iconColor: 'bg-primary/15 text-primary',
    description: (name) => `${name}에게 사인 요청을 받았어요`,
  },
  GIFT_SENT: {
    href: '/mypage/sent-gifts',
    fallback: '탈퇴한 팬',
    icon: Gift,
    iconColor: 'bg-rose-400/12 text-rose-300',
    description: (name) => `${name}에게 사인을 선물했어요`,
  },
  APPLICATION_SUBMITTED: {
    href: creatorApplication, icon: FilePlus, iconColor: 'bg-primary/15 text-primary',
    description: '크리에이터 신청을 제출했어요',
  },
  APPLICATION_REJECTED: {
    href: creatorApplication, icon: FileX, iconColor: 'bg-rose-400/12 text-rose-300',
    description: '크리에이터 신청이 거절되었어요',
  },
  PROFILE_UPDATED: {
    href: '/mypage/profile', icon: UserRound, iconColor: 'bg-sky-400/12 text-sky-300',
    description: '프로필을 변경했어요',
  },
  PERSONAL_SIGNATURE_SAVED: {
    href: signatureSelection, icon: FilePlus, iconColor: 'bg-primary/15 text-primary',
    description: '개인 사인을 저장했어요',
  },
  PERSONAL_SIGNATURE_SAVED_AS_REPRESENTATIVE: {
    href: signatureSelection, icon: Star, iconColor: 'bg-amber-400/12 text-amber-300',
    description: '대표 사인으로 저장했어요',
  },
  PERSONAL_SIGNATURE_UPDATED: {
    href: signatureSelection, icon: PenLine, iconColor: 'bg-sky-400/12 text-sky-300',
    description: '개인 사인 정보를 수정했어요',
  },
  PERSONAL_SIGNATURE_DELETED: {
    href: signatureSelection, icon: Trash2, iconColor: 'bg-rose-400/12 text-rose-300',
    description: '개인 사인을 삭제했어요',
  },
  REPRESENTATIVE_SIGNATURE_SET: {
    href: signatureSelection, icon: Star, iconColor: 'bg-amber-400/12 text-amber-300',
    description: '대표 사인을 지정했어요',
  },
};

const activityDateTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const seoulDateTime = (value: Date): Readonly<{ date: string; time: string }> => {
  const { year, month, day, hour, minute } = Object.fromEntries(
    activityDateTime.formatToParts(value).map(({ type, value: part }) => [type, part]),
  );
  return { date: `${year}.${month}.${day}`, time: `${hour}:${minute}` };
};

const activityCategories: readonly Readonly<{
  label: string;
  field: keyof Omit<ActivitySummary, 'recentActivities'>;
  href: string;
}>[] = [
  { label: '보낸 사인 요청', field: 'signRequestCount', href: '/mypage/sent-requests' },
  { label: '보관 중인 사인', field: 'savedSignCount', href: '/mypage/signatures' },
  { label: '받은 사인 요청', field: 'receivedSignRequestCount', href: '/mypage/received-requests' },
];
const summaryLabelClass = 'text-sm font-bold text-muted-foreground';

export const Dashboard = (): ReactElement => {
  const { session } = useAuthSession();
  const memberRequest = useMemberRequest();
  const summary = useQuery({
    queryKey: [...activitySummaryQueryKey, session?.simpleMember.id],
    enabled: Boolean(session),
    staleTime: Infinity,
    refetchOnMount: 'always',
    gcTime: Infinity,
    retry: false,
    queryFn: async ({ signal }): Promise<ActivitySummary> => {
      const { data } = await memberRequest<ActivitySummary>({
        method: 'GET',
        url: '/api/v1/member/summary',
        signal,
      });
      return data;
    },
  });
  const isCreator: boolean = session?.simpleMember.role === 'CREATOR';
  const visibleCategories = activityCategories.filter(
    ({ field }) => isCreator || field !== 'receivedSignRequestCount',
  );
  const loadingSummary: boolean = summary.isPending || summary.isFetching || summary.isPaused;
  const activities: readonly RecentActivity[] = summary.data?.recentActivities ?? [];
  const today: string = seoulDateTime(new Date()).date;

  return (
    <>
      <div className='mb-6 space-y-3' aria-busy={loadingSummary}>
        <dl className={isCreator ? 'grid gap-3 sm:grid-cols-3' : 'grid gap-3 sm:grid-cols-2'}>
          {visibleCategories.map(({ label, field, href }) => {
            const count: number | undefined = summary.data?.[field];
            return (
              <Card key={field}>
                <dt className={summaryLabelClass}>{label}</dt>
                <dd className='mt-3 flex min-h-11 items-center font-display text-3xl text-primary'>
                  {loadingSummary ? (
                    <span aria-hidden='true' className='h-8 w-12 rounded-md bg-muted motion-safe:animate-pulse' />
                  ) : summary.isError || count === undefined ? (
                    <span aria-hidden='true'>—</span>
                  ) : (
                    <Link
                      href={href}
                      aria-label={`${label} ${count}건`}
                      className='inline-flex min-h-11 min-w-11 items-center justify-center rounded-md bg-primary/10 px-2 leading-none hover:bg-primary/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
                    >
                      {count}
                    </Link>
                  )}
                </dd>
              </Card>
            );
          })}
        </dl>
        {loadingSummary && (
          <p role='status' className='sr-only'>활동 요약을 불러오는 중입니다.</p>
        )}
        {summary.isError && !loadingSummary && (
          <div className='grid justify-items-start gap-3'>
            <p role='alert' className='text-sm text-destructive'>활동 요약을 불러오지 못했습니다.</p>
            <Button type='button' variant='outline' onClick={() => void summary.refetch()} disabled={loadingSummary}>
              다시 시도
            </Button>
          </div>
        )}
      </div>

      <div className='grid items-start gap-4 lg:grid-cols-[2fr_1fr]'>
        <Card asChild>
          <section aria-labelledby='recent-activity'>
            <h2 id='recent-activity' className={summaryLabelClass}>
              최근 활동
            </h2>
            {activities.length > 0 ? (
              <ol className='mt-3 divide-y divide-border' aria-busy={loadingSummary}>
                {activities.map(({ type, id, counterpartName, occurredAt }) => {
                  const row = activityRows[type];
                  if (!row) return null;
                  const Icon: LucideIcon = row.icon;
                  const { date, time } = seoulDateTime(new Date(occurredAt));
                  const name = counterpartName?.trim();
                  const label = 'fallback' in row ? row.description(name ? `${name}님` : row.fallback) : row.description;
                  const href = isCreator && row.href === creatorApplication ? '/mypage/creator' : row.href;
                  return (
                    <li key={`${type}:${id}`}>
                      <Link href={href}
                        className='grid min-h-9 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-1.5 gap-y-0.5 rounded-md px-1.5 py-1.5 text-xs leading-snug transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:grid-cols-[auto_minmax(0,1fr)_auto]'>
                        <span aria-hidden='true' className={`row-span-2 grid size-6 place-items-center rounded-md sm:row-span-1 ${row.iconColor}`}>
                          <Icon className='size-3.5' />
                        </span>
                        <span className='min-w-0 wrap-anywhere'>{label}</span>
                        <time dateTime={occurredAt} className='col-start-2 text-[11px] leading-tight tabular-nums text-muted-foreground sm:col-start-3'>
                          {date === today ? '오늘 · ' : ''}{date} {time}
                        </time>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className='mt-3 grid min-h-20 place-items-center rounded-lg border border-dashed border-border bg-background p-2 text-center text-xs text-muted-foreground'>
                {loadingSummary ? '활동 내역을 불러오는 중입니다.' :
                  summary.isError ? '활동 내역을 불러오지 못했습니다.' : '최근 활동 내역이 없습니다'}
              </p>
            )}
          </section>
        </Card>
        <Card asChild>
          <section aria-labelledby='quick-links'>
            <h2 id='quick-links' className={summaryLabelClass}>
              바로가기
            </h2>
            <Button asChild variant="outline" className="mt-3 w-full">
              <Link href="/mypage/signature-selection">사인 선택</Link>
            </Button>
            <Button asChild variant="outline" className="mt-2 w-full">
              <Link href="/mypage/signature-practice">사인 연습</Link>
            </Button>
          </section>
        </Card>
      </div>
    </>
  );
};
