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
import { Card } from '@/components/ui/card';
import { activityListClass, type ActivityType, type RecentActivity } from './activity-summary';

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

export const RecentActivityList = ({ activities, isCreator, loadingSummary, isError }: Readonly<{
  activities: readonly RecentActivity[];
  isCreator: boolean;
  loadingSummary: boolean;
  isError: boolean;
}>): ReactElement => {
  const activitySlots: readonly (RecentActivity | undefined)[] = Array.from(
    { length: 5 },
    (_, index) => activities[index],
  );
  const hasActivities: boolean = activities.length > 0;
  const today: string = seoulDateTime(new Date()).date;

  return (
    <Card asChild size='sm' className='flex w-full flex-col p-3 sm:p-3'>
      <section aria-label='최근 활동'>
        <div className='relative flex min-h-50 flex-1 flex-col' aria-busy={loadingSummary}>
          <ol
            aria-hidden={!hasActivities}
            className={`grid grid-rows-[repeat(5,minmax(2.5rem,auto))] ${activityListClass}${hasActivities ? '' : ' bg-background'}`}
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
                : isError
                  ? '활동 내역을 불러오지 못했습니다.'
                  : '최근 활동 내역이 없습니다'}
            </p>
          )}
        </div>
      </section>
    </Card>
  );
};
