'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Check, Info } from 'lucide-react';
import type { ReactElement } from 'react';
import { useMemberRequest } from '@/app/_features/hooks/member-request';
import {
  memberQueryKey,
  useAuthSession,
} from '@/app/_features/providers/auth-provider';
import { Button } from '@/components/ui/button';
import { CreatorApplicationForm } from './creator-application-form';
import {
  CREATOR_APPLICATION_URL,
  type CreatorApplicationRequest,
} from './use-creator-request';

type CreatorApplicationResponse = Readonly<{
  application: Readonly<{
    id: number;
    status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
    createdAt: string;
    rejectionAcknowledged: boolean;
  }> | null;
}>;

const applicationDateFormat = new Intl.DateTimeFormat('ko-KR', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Asia/Seoul',
});

export const CreatorApplication = (): ReactElement => {
  const { session } = useAuthSession();
  const memberRequest = useMemberRequest();
  const queryClient = useQueryClient();
  const queryKey = [...memberQueryKey, 'creator-application', session?.simpleMember.id] as const;
  const query = useQuery({
    queryKey,
    enabled: session?.simpleMember.role === 'USER',
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnMount: 'always',
    queryFn: async ({ signal }): Promise<CreatorApplicationResponse> => {
      const { data } = await memberRequest<CreatorApplicationResponse>({
        method: 'GET',
        url: CREATOR_APPLICATION_URL,
        signal,
      });
      return data;
    },
  });
  const mutation = useMutation({
    mutationFn: async (request: CreatorApplicationRequest): Promise<void> => {
      await memberRequest<void>({
        method: 'POST',
        url: CREATOR_APPLICATION_URL,
        data: request,
      });
    },
    onSuccess: async (): Promise<void> => {
      await queryClient.invalidateQueries({ queryKey, exact: true });
    },
  });
  const acknowledgement = useMutation({
    mutationFn: async (applicationId: number): Promise<CreatorApplicationResponse> => {
      const { data } = await memberRequest<CreatorApplicationResponse>({
        method: 'PUT',
        url: `${CREATOR_APPLICATION_URL}/${applicationId}/acknowledgement`,
      });
      return data;
    },
    onSuccess: (data: CreatorApplicationResponse): void => {
      queryClient.setQueryData(queryKey, data);
    },
    onError: async (error: unknown): Promise<void> => {
      if (isAxiosError(error) && error.response?.status === 409) {
        await queryClient.invalidateQueries({ queryKey, exact: true });
      }
    },
  });

  const apply = async (request: CreatorApplicationRequest): Promise<void> => {
    try {
      await mutation.mutateAsync(request);
    } catch {
      // The mutation state renders the submission error.
    }
  };

  if (query.isPending || query.isFetching || query.isPaused) {
    return (
      <div role='status'>
        <span className='sr-only'>신청 기록을 확인하는 중입니다.</span>
        <div aria-hidden='true' className='grid gap-5 rounded-xl border border-border p-4 motion-safe:animate-pulse sm:p-5'>
          {['name', 'url', 'email'].map((field) => (
            <div key={field} className='grid gap-2'>
              <div className='h-4 w-24 rounded bg-muted' />
              <div className='h-9 rounded-md bg-muted' />
            </div>
          ))}
          <div className='h-9 w-24 justify-self-end rounded-md bg-muted' />
        </div>
      </div>
    );
  }

  const application = query.data?.application;
  const submittedAt = application ? new Date(application.createdAt) : null;

  if (
    query.isError ||
    application === undefined ||
    (application === null && mutation.isSuccess) ||
    (submittedAt && Number.isNaN(submittedAt.getTime()))
  ) {
    return (
      <div className='grid justify-items-start gap-3'>
        <p role='alert'>신청 기록을 불러오지 못했습니다.</p>
        <Button
          type='button'
          variant='outline'
          onClick={() => void query.refetch()}
        >
          다시 시도
        </Button>
      </div>
    );
  }

  const canReapply: boolean = application?.status === 'REJECTED' && application.rejectionAcknowledged;

  if (application && submittedAt && !canReapply) {
    const rejected: boolean = application.status === 'REJECTED';
    const ResultIcon = rejected ? Info : Check;
    return (
      <div
        className='grid justify-items-center gap-4 rounded-xl border border-dashed border-border bg-background px-4 py-10 text-center'
      >
        <span className='grid size-12 place-items-center rounded-full bg-primary/15 text-primary'>
          <ResultIcon aria-hidden='true' className='size-5' />
        </span>
        <div role='status' className='grid gap-1 text-sm'>
          <p className='font-bold'>{rejected ? '심사 결과 · 거절' : '크리에이터 신청을 완료했습니다.'}</p>
          {rejected && <p>이번 크리에이터 신청은 승인되지 않았습니다.</p>}
          <p className='text-muted-foreground'>
            {rejected && '신청일 '}
            <time dateTime={application.createdAt}>{applicationDateFormat.format(submittedAt)}</time>
          </p>
        </div>
        {rejected && (
          <>
            {acknowledgement.isError && (
              <p role='alert' className='text-sm text-destructive'>거절 결과를 확인하지 못했습니다. 다시 시도해 주세요.</p>
            )}
            <Button type='button' size='sm' disabled={acknowledgement.isPending}
              onClick={() => acknowledgement.mutate(application.id)}>
              {acknowledgement.isPending ? '확인 중…' : '확인'}
            </Button>
          </>
        )}
      </div>
    );
  }

  return (
    <CreatorApplicationForm
      apply={apply}
      focusName={acknowledgement.isSuccess}
      isSubmitting={mutation.isPending}
      hasSubmitError={mutation.isError}
    />
  );
};
