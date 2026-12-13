import { Inbox, PackageOpen, Send, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { activityListClass, type ActivitySummary } from './activity-summary';

const activityCategories: readonly Readonly<{
  label: string;
  field: keyof Omit<ActivitySummary, 'recentActivities'>;
  href: string;
  icon: LucideIcon;
}>[] = [
  {
    label: '보관 중인 사인',
    field: 'savedSignCount',
    href: '/mypage/signatures',
    icon: PackageOpen,
  },
  {
    label: '보낸 사인 요청',
    field: 'signRequestCount',
    href: '/mypage/sent-requests',
    icon: Send,
  },
  {
    label: '받은 사인 요청',
    field: 'receivedSignRequestCount',
    href: '/mypage/received-requests',
    icon: Inbox,
  },
];

export const SignatureCounts = ({ counts, isCreator, loadingSummary, isError, onRetry }: Readonly<{
  counts: ActivitySummary | undefined;
  isCreator: boolean;
  loadingSummary: boolean;
  isError: boolean;
  onRetry: () => void;
}>): ReactElement => {
  const visibleCategories = activityCategories.filter(
    ({ field }) => isCreator || field !== 'receivedSignRequestCount',
  );

  return (
    <div className='min-w-0 self-start space-y-3' aria-busy={loadingSummary}>
      <Card size='sm' className='p-3 sm:p-3'>
        <dl
          aria-label='사인 요청 및 보관 건수'
          className={activityListClass}
        >
          {visibleCategories.map(({ label, field, href, icon: Icon }) => {
            const count: number | undefined = counts?.[field];
            return (
              <div
                key={field}
                className='flex min-w-0 items-center justify-between gap-2 px-1.5'
              >
                <dt className='flex min-w-0 items-center gap-2 text-[13px] leading-snug'>
                  <Icon
                    aria-hidden='true'
                    className='size-4 shrink-0 text-primary'
                  />
                  {label}
                </dt>
                <dd className='flex min-h-10 shrink-0 items-center justify-end text-[13px] font-medium text-primary tabular-nums'>
                  {loadingSummary ? (
                    <span
                      aria-hidden='true'
                      className='h-5 w-10 rounded-md bg-muted motion-safe:animate-pulse'
                    />
                  ) : isError || count === undefined ? (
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
                        className='text-[11px] text-muted-foreground'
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
      </Card>
      {loadingSummary && (
        <p role='status' className='sr-only'>
          활동 요약을 불러오는 중입니다.
        </p>
      )}
      {isError && !loadingSummary && (
        <div className='grid justify-items-start gap-3'>
          <p role='alert' className='text-sm text-destructive'>
            활동 요약을 불러오지 못했습니다.
          </p>
          <Button
            type='button'
            variant='outline'
            onClick={onRetry}
            disabled={loadingSummary}
          >
            다시 시도
          </Button>
        </div>
      )}
    </div>
  );
};
