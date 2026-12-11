'use client';

import { useQuery } from '@tanstack/react-query';
import {
  FilePlus,
  FileX,
  Gift,
  Inbox,
  PackageOpen,
  PenLine,
  Send,
  Star,
  Trash2,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { SavedSignatureImage } from '@/app/_features/components/saved-signature';
import { useMemberRequest } from '@/app/_features/hooks/member-request';
import { usePersonalSignatures, type PersonalSignature } from '@/app/_features/hooks/use-personal-signatures';
import {
  activitySummaryQueryKey,
  useAuthSession,
} from '@/app/_features/providers/auth-provider';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

type ActivityType =
  | 'REQUEST_SENT'
  | 'SIGNATURE_RECEIVED'
  | 'REQUEST_RECEIVED'
  | 'GIFT_SENT'
  | 'APPLICATION_SUBMITTED'
  | 'APPLICATION_REJECTED'
  | 'PROFILE_UPDATED'
  | 'PERSONAL_SIGNATURE_SAVED'
  | 'PERSONAL_SIGNATURE_SAVED_AS_REPRESENTATIVE'
  | 'PERSONAL_SIGNATURE_UPDATED'
  | 'PERSONAL_SIGNATURE_DELETED'
  | 'REPRESENTATIVE_SIGNATURE_SET';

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
const activityRows: Readonly<
  Record<
    ActivityType,
    Readonly<{
      href: string;
      icon: LucideIcon;
      iconColor: string;
    }> &
      (
        | Readonly<{ description: string }>
        | Readonly<{ description: (name: string) => string; fallback: string }>
      )
  >
> = {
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
    href: creatorApplication,
    icon: FilePlus,
    iconColor: 'bg-primary/15 text-primary',
    description: '크리에이터 신청을 제출했어요',
  },
  APPLICATION_REJECTED: {
    href: creatorApplication,
    icon: FileX,
    iconColor: 'bg-rose-400/12 text-rose-300',
    description: '크리에이터 신청이 거절되었어요',
  },
  PROFILE_UPDATED: {
    href: '/mypage/profile',
    icon: UserRound,
    iconColor: 'bg-sky-400/12 text-sky-300',
    description: '프로필을 변경했어요',
  },
  PERSONAL_SIGNATURE_SAVED: {
    href: signatureSelection,
    icon: FilePlus,
    iconColor: 'bg-primary/15 text-primary',
    description: '개인 사인을 저장했어요',
  },
  PERSONAL_SIGNATURE_SAVED_AS_REPRESENTATIVE: {
    href: signatureSelection,
    icon: Star,
    iconColor: 'bg-amber-400/12 text-amber-300',
    description: '대표 사인으로 저장했어요',
  },
  PERSONAL_SIGNATURE_UPDATED: {
    href: signatureSelection,
    icon: PenLine,
    iconColor: 'bg-sky-400/12 text-sky-300',
    description: '개인 사인 정보를 수정했어요',
  },
  PERSONAL_SIGNATURE_DELETED: {
    href: signatureSelection,
    icon: Trash2,
    iconColor: 'bg-rose-400/12 text-rose-300',
    description: '개인 사인을 삭제했어요',
  },
  REPRESENTATIVE_SIGNATURE_SET: {
    href: signatureSelection,
    icon: Star,
    iconColor: 'bg-amber-400/12 text-amber-300',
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

const seoulDateTime = (
  value: Date,
): Readonly<{ date: string; time: string }> => {
  const { year, month, day, hour, minute } = Object.fromEntries(
    activityDateTime
      .formatToParts(value)
      .map(({ type, value: part }) => [type, part]),
  );
  return { date: `${year}.${month}.${day}`, time: `${hour}:${minute}` };
};

const activityCategories: readonly Readonly<{
  label: string;
  field: keyof Omit<ActivitySummary, 'recentActivities'>;
  href: string;
  icon: LucideIcon;
}>[] = [
  {
    label: '보낸 사인 요청',
    field: 'signRequestCount',
    href: '/mypage/sent-requests',
    icon: Send,
  },
  {
    label: '보관 중인 사인',
    field: 'savedSignCount',
    href: '/mypage/signatures',
    icon: PackageOpen,
  },
  {
    label: '받은 사인 요청',
    field: 'receivedSignRequestCount',
    href: '/mypage/received-requests',
    icon: Inbox,
  },
];
const emptyStateClass = 'grid min-h-28 flex-1 place-items-center rounded-lg border border-dashed border-border bg-background p-2 text-center text-[13px] text-muted-foreground';

export const Dashboard = (): ReactElement => {
  const { session } = useAuthSession();
  const memberRequest = useMemberRequest();
  const { list: personalSignatures } = usePersonalSignatures();
  const representativeSignature: PersonalSignature | undefined = personalSignatures.data?.find(
    ({ representative }) => representative,
  );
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
  const loadingSummary: boolean =
    summary.isPending || summary.isFetching || summary.isPaused;
  const activities: readonly RecentActivity[] =
    summary.data?.recentActivities ?? [];
  const activitySlots: readonly (RecentActivity | undefined)[] = Array.from(
    { length: 5 },
    (_, index) => activities[index],
  );
  const hasActivities: boolean = activities.length > 0;
  const today: string = seoulDateTime(new Date()).date;

  return (
    <div className='grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]'>
      <Card asChild size='sm' className='flex w-full flex-col p-3 sm:p-3'>
        <section aria-label='최근 활동'>
          <div className='relative flex min-h-50 flex-1 flex-col' aria-busy={loadingSummary}>
            <ol
              aria-hidden={!hasActivities}
              className={`grid grid-rows-[repeat(5,minmax(2.5rem,auto))] divide-y divide-border [&>li:last-child]:border-b [&>li:last-child]:border-border ${
                hasActivities ? '' : 'rounded-lg bg-background outline-1 -outline-offset-1 outline-dashed outline-border'
              }`}
            >
              {activitySlots.map((activity, index) => {
                const row = activity && activityRows[activity.type];
                if (!activity || !row) return <li key={`empty-${index}`} aria-hidden='true' />;
                const { type, id, counterpartName, occurredAt } = activity;
                const Icon: LucideIcon = row.icon;
                const { date, time } = seoulDateTime(new Date(occurredAt));
                const name = counterpartName?.trim();
                const label =
                  'fallback' in row
                    ? row.description(name ? `${name}님` : row.fallback)
                    : row.description;
                const href =
                  isCreator && row.href === creatorApplication
                    ? '/mypage/creator'
                    : row.href;
                return (
                  <li key={`${type}:${id}`}>
                    <Link
                      href={href}
                      className='grid h-full grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 rounded-md px-1.5 py-0.5 text-[13px] leading-snug transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:grid-cols-[auto_minmax(0,1fr)_auto]'
                    >
                      <span
                        aria-hidden='true'
                        className={`row-span-2 grid size-6 place-items-center rounded-md sm:row-span-1 ${row.iconColor}`}
                      >
                        <Icon className='size-3.5' />
                      </span>
                      <span className='min-w-0 wrap-anywhere'>{label}</span>
                      <time
                        dateTime={occurredAt}
                        className='col-start-2 text-[11px] leading-tight tabular-nums text-muted-foreground sm:col-start-3'
                      >
                        {date === today ? '오늘 · ' : ''}
                        {date} {time}
                      </time>
                    </Link>
                  </li>
                );
              })}
            </ol>
            {!hasActivities && (
              <p className='pointer-events-none absolute inset-0 grid place-items-center p-2 text-center text-[13px] text-muted-foreground'>
                {loadingSummary
                  ? '활동 내역을 불러오는 중입니다.'
                  : summary.isError
                    ? '활동 내역을 불러오지 못했습니다.'
                    : '최근 활동 내역이 없습니다'}
              </p>
            )}
          </div>
        </section>
      </Card>
      <div className='min-w-0 self-start space-y-3' aria-busy={loadingSummary}>
        <dl aria-label='사인 요청 및 보관 건수' className='w-full divide-y divide-border rounded-xl border border-border p-3'>
          {visibleCategories.map(({ label, field, href, icon: Icon }) => {
            const count: number | undefined = summary.data?.[field];
            return (
              <div
                key={field}
                className='flex min-w-0 items-center justify-between gap-2 py-1'
              >
                <dt className='flex min-w-0 items-center gap-2 text-[13px] font-semibold text-foreground'>
                  <Icon
                    aria-hidden='true'
                    className='size-4 shrink-0 text-primary'
                  />
                  {label}
                </dt>
                <dd className='flex min-h-10 shrink-0 items-center justify-end text-base font-semibold text-primary tabular-nums'>
                  {loadingSummary ? (
                    <span
                      aria-hidden='true'
                      className='h-5 w-10 rounded-md bg-muted motion-safe:animate-pulse'
                    />
                  ) : summary.isError || count === undefined ? (
                    <span aria-hidden='true'>—</span>
                  ) : (
                    <Link
                      href={href}
                      aria-label={`${label} ${count}건`}
                      className='inline-flex min-h-10 min-w-10 items-baseline justify-end gap-1 rounded-md px-1 py-2.5 leading-none transition-colors hover:text-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
                    >
                      {count}
                      <span
                        aria-hidden='true'
                        className='text-xs font-medium text-muted-foreground'
                      >
                        건
                      </span>
                    </Link>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
        {loadingSummary && (
          <p role='status' className='sr-only'>
            활동 요약을 불러오는 중입니다.
          </p>
        )}
        {summary.isError && !loadingSummary && (
          <div className='grid justify-items-start gap-3'>
            <p role='alert' className='text-sm text-destructive'>
              활동 요약을 불러오지 못했습니다.
            </p>
            <Button
              type='button'
              variant='outline'
              onClick={() => void summary.refetch()}
              disabled={loadingSummary}
            >
              다시 시도
            </Button>
          </div>
        )}
      </div>
      <Card asChild size='sm' className='p-3 sm:p-3'>
        <section aria-label='대표 사인' className='flex flex-col'>
          {personalSignatures.isPending ? (
            <p role='status' className={emptyStateClass}>대표 사인을 불러오는 중입니다.</p>
          ) : personalSignatures.isError ? (
            <p role='alert' className={emptyStateClass}>대표 사인을 불러오지 못했습니다.</p>
          ) : representativeSignature ? (
            <div className='grid min-h-24 flex-1 place-items-center'>
              <div className='w-full max-w-64'>
                <SavedSignatureImage
                  id={representativeSignature.id}
                  alt={representativeSignature.title?.trim() || '내 대표 사인'}
                />
              </div>
            </div>
          ) : (
            <p className={emptyStateClass}>지정된 대표 사인이 없습니다.</p>
          )}
        </section>
      </Card>
      <Card asChild size='sm' className='p-3 sm:p-3'>
        <section aria-label='바로가기' className='flex flex-col justify-center gap-2'>
          <Button
            asChild
            variant='outline'
            size='sm'
            className='h-9 w-full text-[13px]'
          >
            <Link href='/mypage/signature-selection'>사인 선택</Link>
          </Button>
          <Button
            asChild
            variant='outline'
            size='sm'
            className='h-9 w-full text-[13px]'
          >
            <Link href='/mypage/signature-practice'>사인 연습</Link>
          </Button>
        </section>
      </Card>
    </div>
  );
};
