'use client';

import { Skeleton } from '@/components/ui/skeleton';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
} from 'react';
import { MemberNickname } from '@/app/_features/components/member-nickname';
import { ProfileAvatar } from '@/app/_features/components/profile-avatar';
import { useMemberRequest } from '@/app/_features/hooks/member-request';
import { useAuthSession } from '@/app/_features/providers/auth-provider';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CreatorDecisionDialog } from './creator-decision-dialog';
import { userManagementHref } from './admin-users';
import {
  adminApplicationsKey,
  applicationDate,
  applicationStatusLabel,
  creatorApplicationsApi,
  creatorApplicationsPath,
  safeApplicationHomepage,
  type ApplicationDecision,
  type ApplicationDetail,
  type ApplicationSummary,
} from './creator-applications';

export const CreatorApplicationDetail = (): ReactElement => {
  const { applicationId } = useParams<{ applicationId: string }>();
  const validId: boolean = /^[1-9][0-9]{0,18}$/.test(applicationId);
  const { session } = useAuthSession();
  const memberRequest = useMemberRequest();
  const queryClient = useQueryClient();
  const [decision, setDecision] = useState<ApplicationDecision | null>(null);
  const [reason, setReason] = useState<string>('');
  const [feedback, setFeedback] = useState<string>('');
  const [decisionError, setDecisionError] = useState<string>('');
  const submitting = useRef<boolean>(false);
  const queryRoot = adminApplicationsKey(session?.simpleMember.id);
  const detailKey = [...queryRoot, 'detail', applicationId] as const;
  const endpoint = `${creatorApplicationsApi}/${applicationId}`;
  const detail = useQuery({
    queryKey: detailKey,
    enabled: session?.simpleMember.role === 'ADMIN' && validId,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
    retry: false,
    queryFn: async ({ signal }): Promise<ApplicationDetail> => {
      const { data } = await memberRequest<ApplicationDetail>({
        method: 'GET',
        url: endpoint,
        signal,
      });
      return data;
    },
  });
  const viewedAttempt = useRef<string | null>(null);
  const viewed = useMutation({
    retry: false,
    mutationFn: async (id: string): Promise<ApplicationDetail> => {
      const { data } = await memberRequest<ApplicationDetail>({
        method: 'PUT',
        url: `${creatorApplicationsApi}/${id}/viewed`,
      });
      return data;
    },
    onSuccess: (application, id): void => {
      queryClient.setQueryData([...queryRoot, 'detail', id], application);
      queryClient.setQueryData<readonly ApplicationSummary[]>(
        [...queryRoot, 'list', 'PENDING'],
        (items) =>
          items
            ?.filter(
              (item) =>
                item.id !== application.id || application.status === 'PENDING',
            )
            .map((item) =>
              item.id === application.id
                ? { ...item, firstViewedAt: application.firstViewedAt }
                : item,
            ),
      );
      void queryClient.invalidateQueries({ queryKey: [...queryRoot, 'list'] });
      void queryClient.invalidateQueries({
        queryKey: [...queryRoot, 'unread-count'],
      });
    },
  });
  const markViewed = viewed.mutate;
  const needsView: boolean =
    detail.data?.status === 'PENDING' && detail.data.firstViewedAt === null;
  useEffect(() => {
    if (
      !detail.isFetchedAfterMount ||
      detail.isFetching ||
      detail.isError ||
      !needsView ||
      viewedAttempt.current === applicationId
    )
      return;
    viewedAttempt.current = applicationId;
    markViewed(applicationId);
  }, [
    applicationId,
    detail.isError,
    detail.isFetchedAfterMount,
    detail.isFetching,
    markViewed,
    needsView,
  ]);

  const save = useMutation({
    retry: false,
    mutationFn: async (
      status: ApplicationDecision,
    ): Promise<ApplicationDetail> => {
      const { data } = await memberRequest<ApplicationDetail>({
        method: 'PUT',
        url: `${endpoint}/decision`,
        data: { status, reason: reason.trim() },
      });
      return data;
    },
  });

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!decision || submitting.current) return;
    submitting.current = true;
    setDecisionError('');
    try {
      const updated: ApplicationDetail = await save.mutateAsync(decision);
      queryClient.setQueryData(detailKey, updated);
      void queryClient.invalidateQueries({ queryKey: [...queryRoot, 'list'] });
      void queryClient.invalidateQueries({
        queryKey: [...queryRoot, 'unread-count'],
      });
      setDecision(null);
      setFeedback(
        updated.status === 'ACCEPTED'
          ? '신청을 승인했습니다.'
          : '신청을 거절했습니다.',
      );
    } catch (error: unknown) {
      const status: number | undefined = isAxiosError(error)
        ? error.response?.status
        : undefined;
      if (status === 422) {
        setDecisionError(
          '신청 이름을 닉네임으로 사용할 수 없습니다. 이름이 비어 있거나 255자를 초과하는지 확인해 주세요.',
        );
      } else if (status === 409) {
        const current = await detail.refetch();
        void queryClient.invalidateQueries({
          queryKey: [...queryRoot, 'list'],
        });
        void queryClient.invalidateQueries({
          queryKey: [...queryRoot, 'unread-count'],
        });
        if (
          !current.isError &&
          current.data &&
          current.data.status !== 'PENDING'
        ) {
          setDecision(null);
          setFeedback('이미 처리된 신청입니다. 최신 상태를 표시했습니다.');
        } else {
          setDecisionError(
            '신청을 처리할 수 없습니다. 신청자의 상태를 확인해 주세요.',
          );
        }
      } else {
        setDecisionError('신청을 처리하지 못했습니다. 다시 시도해 주세요.');
      }
    } finally {
      submitting.current = false;
    }
  };

  const locked: boolean =
    save.isPending || detail.isFetching || viewed.isPending;
  const back = save.isPending ? (
    <Button type='button' variant='ghost' size='sm' disabled>
      <ArrowLeft aria-hidden='true' /> 신청 목록
    </Button>
  ) : (
    <Button asChild variant='ghost' size='sm'>
      <Link href={creatorApplicationsPath}>
        <ArrowLeft aria-hidden='true' /> 신청 목록
      </Link>
    </Button>
  );

  if (!validId || detail.isError || !detail.data) {
    const notFound: boolean =
      !validId ||
      (isAxiosError(detail.error) && detail.error.response?.status === 404);
    return (
      <div className='space-y-3'>
        {back}
        {!validId || detail.isError ? (
          <p role='alert' className='text-sm text-destructive'>
            {notFound
              ? '신청서를 찾을 수 없습니다.'
              : '신청서를 불러오지 못했습니다.'}
          </p>
        ) : (
          <div
            role='status'
            aria-label='신청서를 불러오는 중입니다.'
            className='space-y-4 rounded-xl border border-border p-4'
          >
            <div className='flex items-center gap-3'>
              <Skeleton className='size-10 rounded-full' />
              <Skeleton className='h-4 w-32' />
            </div>
            <Skeleton className='h-4 w-48 max-w-full' />
            <Skeleton className='h-24 w-full rounded-lg' />
          </div>
        )}
        {detail.isError && !notFound && (
          <Button
            type='button'
            size='sm'
            variant='outline'
            className='border-border'
            disabled={detail.isFetching}
            onClick={() => void detail.refetch()}
          >
            다시 시도
          </Button>
        )}
      </div>
    );
  }

  const application: ApplicationDetail = detail.data;
  const homepage: string | undefined = safeApplicationHomepage(
    application.homepage,
  );
  const action = decision === 'ACCEPTED' ? '승인' : '거절';
  const hasDecision: boolean =
    application.status === 'ACCEPTED' || application.status === 'REJECTED';

  return (
    <div className='space-y-4'>
      <div className='flex flex-wrap gap-2'>
        {back}
        {application.status === 'ACCEPTED' && application.memberId && (
          <Button asChild size='sm' variant='outline'>
            <Link
              href={userManagementHref(
                {
                  role:
                    application.currentRole === 'CREATOR' ? 'CREATOR' : 'USER',
                  nickname: '',
                  page: 0,
                },
                application.memberId,
              )}
            >
              유저 상세 보기
            </Link>
          </Button>
        )}
      </div>
      {needsView && viewed.isError && viewed.variables === applicationId && (
        <div className='flex flex-wrap items-center gap-2'>
          <p role='alert' className='text-sm text-destructive'>
            미확인 상태를 갱신하지 못했습니다.
          </p>
          <Button
            type='button'
            size='sm'
            variant='outline'
            disabled={locked}
            onClick={() => markViewed(applicationId)}
          >
            확인 다시 시도
          </Button>
        </div>
      )}
      <article className='overflow-hidden rounded-xl border border-border bg-background/50'>
        <header className='flex flex-wrap items-start justify-between gap-3 border-b border-border bg-primary/5 px-4 py-4 sm:px-5'>
          <div className='flex min-w-0 items-center gap-3'>
            <ProfileAvatar src={application.profileImage ?? null} size={44} />
            <div className='min-w-0'>
              <p className='text-xs text-muted-foreground'>신청 닉네임</p>
              <h3 className='mt-0.5 wrap-anywhere text-lg leading-snug font-semibold'>
                {application.name}
              </h3>
              <p className='mt-1 flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground'>
                <span>현재 닉네임</span>
                <MemberNickname
                  nickname={application.currentNickname ?? '정보 없음'}
                  role={application.currentRole}
                />
              </p>
            </div>
          </div>
          <Badge
            variant='outline'
            className={
              application.status === 'REJECTED'
                ? 'border-destructive/30 bg-destructive/10 text-destructive'
                : 'border-primary/25 bg-primary/10 text-primary'
            }
          >
            {applicationStatusLabel[application.status]}
          </Badge>
        </header>
        <dl className='grid gap-x-6 gap-y-4 px-4 py-4 text-sm sm:grid-cols-2 sm:px-5'>
          <div className='min-w-0'>
            <dt className='text-xs text-muted-foreground'>대표 주소</dt>
            <dd className='mt-1 wrap-anywhere'>
              {homepage ? (
                <a
                  className='inline-flex min-w-0 max-w-full items-baseline gap-1.5 text-primary underline-offset-2 hover:underline'
                  href={homepage}
                  target='_blank'
                  rel='noreferrer'
                >
                  <span className='min-w-0 wrap-anywhere'>
                    {application.homepage}
                  </span>
                  <ExternalLink
                    aria-hidden='true'
                    className='size-3 shrink-0 self-center'
                  />
                </a>
              ) : (
                application.homepage
              )}
            </dd>
          </div>
          <div>
            <dt className='text-xs text-muted-foreground'>연락 이메일</dt>
            <dd className='mt-1 wrap-anywhere'>
              {application.email || '미입력'}
            </dd>
          </div>
          <div>
            <dt className='text-xs text-muted-foreground'>신청일</dt>
            <dd className='mt-1'>
              <time dateTime={application.createdAt}>
                {applicationDate.format(new Date(application.createdAt))}
              </time>
            </dd>
          </div>
          {application.status === 'CANCELED' && application.canceledAt && (
            <div>
              <dt className='text-xs text-muted-foreground'>취소일</dt>
              <dd className='mt-1'>
                <time dateTime={application.canceledAt}>
                  {applicationDate.format(new Date(application.canceledAt))}
                </time>
              </dd>
            </div>
          )}
        </dl>
        <dl className='divide-y divide-border border-t border-border px-4 text-sm sm:px-5'>
          <div className='py-4'>
            <dt className='font-medium'>크리에이터 소개</dt>
            <dd className='mt-2 leading-relaxed whitespace-pre-wrap wrap-anywhere text-muted-foreground'>
              {application.introduction ?? '미입력'}
            </dd>
          </div>
          {hasDecision && (
            <div className='py-4'>
              <dt className='font-medium'>처리 이유</dt>
              <dd className='mt-2 leading-relaxed whitespace-pre-wrap wrap-anywhere text-muted-foreground'>
                {application.decisionReason ?? '미입력'}
              </dd>
            </div>
          )}
        </dl>
        {application.status === 'PENDING' && (
          <footer className='flex flex-wrap justify-end gap-2 border-t border-border px-4 py-3 sm:px-5'>
            {(['ACCEPTED', 'REJECTED'] as const).map((status) => (
              <Button
                key={status}
                type='button'
                size='sm'
                disabled={locked}
                variant={status === 'ACCEPTED' ? 'default' : 'outline'}
                onClick={() => {
                  setReason('');
                  setFeedback('');
                  setDecisionError('');
                  setDecision(status);
                }}
              >
                {applicationStatusLabel[status]}
              </Button>
            ))}
          </footer>
        )}
      </article>
      <p
        role='status'
        className='empty:hidden text-sm font-medium text-primary'
      >
        {feedback}
      </p>
      <CreatorDecisionDialog
        open={decision !== null}
        action={action}
        name={application.name}
        reason={reason}
        locked={locked}
        error={decisionError}
        onReasonChange={setReason}
        onClose={() => {
          if (!submitting.current) setDecision(null);
        }}
        onCancel={() => setDecision(null)}
        onSubmit={submit}
      />
    </div>
  );
};
