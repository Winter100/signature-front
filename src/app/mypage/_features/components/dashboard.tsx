'use client';

import { useQuery } from '@tanstack/react-query';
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
import type { ActivitySummary } from './activity-summary';
import { RecentActivityList } from './recent-activity';
import { SignatureCounts } from './signature-counts';

const emptyStateClass = 'grid min-h-28 flex-1 place-items-center rounded-lg border border-dashed border-border bg-background p-2 text-center text-[13px] text-muted-foreground';

const RepresentativeSignatureCard = (): ReactElement => {
  const { list: personalSignatures } = usePersonalSignatures();
  const representativeSignature: PersonalSignature | undefined = personalSignatures.data?.find(
    ({ representative }) => representative,
  );
  return (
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
  );
};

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
  const loadingSummary: boolean =
    summary.isPending || summary.isFetching || summary.isPaused;

  return (
    <div className='grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]'>
      <RecentActivityList
        activities={summary.data?.recentActivities ?? []}
        isCreator={isCreator}
        loadingSummary={loadingSummary}
        isError={summary.isError}
      />
      <SignatureCounts
        counts={summary.data}
        isCreator={isCreator}
        loadingSummary={loadingSummary}
        isError={summary.isError}
        onRetry={() => void summary.refetch()}
      />
      <RepresentativeSignatureCard />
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
