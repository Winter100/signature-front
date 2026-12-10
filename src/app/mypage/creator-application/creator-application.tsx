'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Check, Info } from 'lucide-react';
import { useRef, useState, type ReactElement } from 'react';
import { useMemberRequest } from '@/app/_features/hooks/member-request';
import {
  activitySummaryQueryKey,
  memberQueryKey,
  useAuthSession,
} from '@/app/_features/providers/auth-provider';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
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
  const [cancelOpen, setCancelOpen] = useState<boolean>(false);
  const cancelInFlight = useRef<boolean>(false);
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
    retry: false,
    mutationFn: async (request: CreatorApplicationRequest): Promise<void> => {
      await memberRequest<void>({
        method: 'POST',
        url: CREATOR_APPLICATION_URL,
        data: request,
      });
    },
    onSuccess: async (): Promise<void> => {
      void queryClient.invalidateQueries({ queryKey: activitySummaryQueryKey });
      await queryClient.invalidateQueries({ queryKey, exact: true });
    },
    onError: async (error: unknown): Promise<void> => {
      if (isAxiosError(error) && error.response?.status === 409) {
        await queryClient.invalidateQueries({ queryKey, exact: true });
      }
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
  const cancellation = useMutation({
    retry: false,
    mutationFn: async (applicationId: number): Promise<CreatorApplicationResponse> => {
      const { data } = await memberRequest<CreatorApplicationResponse>({
        method: 'PUT',
        url: `${CREATOR_APPLICATION_URL}/${applicationId}/cancel`,
      });
      return data;
    },
    onSuccess: async (data: CreatorApplicationResponse): Promise<void> => {
      await queryClient.cancelQueries({ queryKey, exact: true });
      mutation.reset();
      acknowledgement.reset();
      setCancelOpen(false);
      queryClient.setQueryData(queryKey, data);
    },
    onError: async (error: unknown): Promise<void> => {
      if (isAxiosError(error) && error.response?.status === 409) {
        setCancelOpen(false);
        await queryClient.invalidateQueries({ queryKey, exact: true });
      }
    },
    onSettled: (): void => {
      cancelInFlight.current = false;
    },
  });

  const apply = async (request: CreatorApplicationRequest): Promise<void> => {
    await mutation.mutateAsync(request);
  };

  const checking: boolean = query.isFetching || query.isPaused;
  const busy: boolean = checking || mutation.isPending || acknowledgement.isPending || cancellation.isPending;

  if (query.isPending) {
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
    query.isLoadingError ||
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
          disabled={busy}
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
            <Button type='button' size='sm' disabled={busy}
              onClick={() => acknowledgement.mutate(application.id)}>
              {acknowledgement.isPending ? '확인 중…' : '확인'}
            </Button>
          </>
        )}
        {cancellation.isError && !cancelOpen && (
          <p role='alert' className='text-sm text-destructive'>현재 신청 상태를 다시 확인해 주세요.</p>
        )}
        {application.status === 'PENDING' && (
          <>
            <Button type='button' size='sm' variant='outline' disabled={busy} onClick={() => {
              cancellation.reset();
              setCancelOpen(true);
            }}>
              신청 취소
            </Button>
            <Dialog open={cancelOpen} onOpenChange={(open) => {
              if (!open && !busy && !cancelInFlight.current) setCancelOpen(false);
            }}>
              <DialogContent aria-busy={busy} showCloseButton={false}>
                <DialogTitle>크리에이터 신청을 취소할까요?</DialogTitle>
                <DialogDescription>취소하면 새 신청서를 작성할 수 있습니다.</DialogDescription>
                {cancellation.isError && <p role='alert' className='text-sm text-destructive'>신청을 취소하지 못했습니다. 다시 시도해 주세요.</p>}
                <div className='flex justify-end gap-2'>
                  <Button type='button' variant='outline' disabled={busy} onClick={() => setCancelOpen(false)}>돌아가기</Button>
                  <Button type='button' variant='destructive' disabled={busy} onClick={() => {
                    if (busy || cancelInFlight.current) return;
                    cancelInFlight.current = true;
                    cancellation.mutate(application.id);
                  }}>
                    {cancellation.isPending ? '취소 중…' : '신청 취소 확인'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </>
        )}
      </div>
    );
  }

  return (
    <>
      {cancellation.isSuccess && <p role='status' className='mb-3 text-sm text-primary'>신청을 취소했습니다.</p>}
      <CreatorApplicationForm
        apply={apply}
        focusName={!busy && (acknowledgement.isSuccess || cancellation.isSuccess)}
        busy={busy}
        isSubmitting={mutation.isPending}
        hasSubmitError={mutation.isError}
        resetSubmit={() => {
          mutation.reset();
          cancellation.reset();
        }}
      />
    </>
  );
};
