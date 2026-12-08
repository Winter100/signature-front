'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { useMemberRequest } from '@/app/_features/hooks/member-request';
import { activitySummaryQueryKey, useAuthSession } from '@/app/_features/providers/auth-provider';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

type ActivitySummary = Readonly<{
  signRequestCount: number;
  savedSignCount: number;
  receivedSignRequestCount: number;
}>;

const activityCategories: readonly Readonly<{
  label: string;
  field: keyof ActivitySummary;
  href: string;
}>[] = [
  { label: '보낸 사인 요청', field: 'signRequestCount', href: '/mypage/sent-requests' },
  { label: '보관 중인 사인', field: 'savedSignCount', href: '/mypage/signatures' },
  { label: '받은 사인 요청', field: 'receivedSignRequestCount', href: '/mypage/received-requests' },
];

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

  return (
    <>
      <div className='mb-6 space-y-3' aria-busy={loadingSummary}>
        <dl className={isCreator ? 'grid gap-3 sm:grid-cols-3' : 'grid gap-3 sm:grid-cols-2'}>
          {visibleCategories.map(({ label, field, href }) => {
            const count: number | undefined = summary.data?.[field];
            return (
              <Card key={field}>
                <dt className='text-sm font-bold text-muted-foreground'>{label}</dt>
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
            <h2 id='recent-activity' className='font-display text-xl'>
              최근 활동
            </h2>
            <div className='mt-4 grid min-h-36 place-items-center rounded-xl border border-dashed border-border bg-background p-4 text-center text-sm text-muted-foreground'>
              활동 내역은 준비 중입니다.
            </div>
          </section>
        </Card>
        <Card asChild>
          <section aria-labelledby='quick-links'>
            <h2 id='quick-links' className='font-display text-xl'>
              바로가기
            </h2>
            <Button asChild variant="outline" className="mt-4 w-full">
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
