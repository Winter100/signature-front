'use client';

import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { ChevronRight, Inbox } from 'lucide-react';
import { useRef, useState, type ReactElement } from 'react';
import { MemberNickname } from '@/app/_features/components/member-nickname';
import { ProfileAvatar } from '@/app/_features/components/profile-avatar';
import { useMemberRequest } from '@/app/_features/hooks/member-request';
import { activitySummaryQueryKey, memberQueryKey } from '@/app/_features/providers/auth-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { requestStatuses, type ReceivedRequest, type RequestStatus } from '../data/received-requests';
import { useReceivedRequests } from '../data/use-received-requests';

const statusDisplay: Readonly<
  Record<RequestStatus, Readonly<{ label: string; empty: string }>>
> = {
  PENDING: { label: '대기', empty: '대기 중인 요청이 없습니다.' },
  RESOLVE: { label: '완료', empty: '완료된 요청이 없습니다.' },
  REJECT: { label: '거절', empty: '거절된 요청이 없습니다.' },
};
const dateFormat = new Intl.DateTimeFormat('ko-KR', {
  dateStyle: 'medium',
  timeZone: 'Asia/Seoul',
});
const requestTimeFormat = new Intl.DateTimeFormat('ko-KR', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Seoul',
});
const rowTimeFormat = new Intl.DateTimeFormat('ko-KR', {
  timeStyle: 'short',
  timeZone: 'Asia/Seoul',
});

const RequestRow = ({
  request, onFeedback,
}: Readonly<{ request: ReceivedRequest; onFeedback: (message: string) => void }>): ReactElement => {
  const { fan, nickname, status, createdAt, signInscription, messageToCreator } = request;
  const [open, setOpen] = useState<boolean>(false);
  const [confirming, setConfirming] = useState<boolean>(false);
  const rejecting = useRef<boolean>(false);
  const memberRequest = useMemberRequest();
  const queryClient = useQueryClient();
  const receivedKey = [...memberQueryKey, 'received-sign-requests', request.creator.id] as const;
  const pendingKey = [...receivedKey, 'PENDING'] as const;
  const reject = useMutation({
    retry: false,
    mutationFn: async (): Promise<void> => {
      await memberRequest<void>({ method: 'PUT', url: `/api/v1/sign/request/${request.id}/reject` });
    },
    onSuccess: async (): Promise<void> => {
      await queryClient.cancelQueries({ queryKey: pendingKey, exact: true });
      setOpen(false);
      queryClient.setQueryData<readonly ReceivedRequest[]>(pendingKey, (items) =>
        items?.filter(({ id }) => id !== request.id),
      );
      void queryClient.invalidateQueries({ queryKey: [...receivedKey, 'REJECT'], exact: true });
      void queryClient.invalidateQueries({ queryKey: [...activitySummaryQueryKey, request.creator.id], exact: true });
      onFeedback('사인 요청을 거절했습니다.');
    },
    onError: (error: unknown): void => {
      if (isAxiosError(error) && error.response?.status === 409) {
        onFeedback('이미 처리된 요청입니다. 목록을 갱신했습니다.');
        setOpen(false);
        void queryClient.invalidateQueries({ queryKey: receivedKey });
        void queryClient.invalidateQueries({ queryKey: [...activitySummaryQueryKey, request.creator.id], exact: true });
      }
    },
    onSettled: (): void => { rejecting.current = false; },
  });
  const display = statusDisplay[status];
  const requestDate: Date = new Date(createdAt);
  const fields = [
    { label: '사인에 들어갈 이름', value: nickname },
    { label: '사인에 넣을 문구', value: signInscription },
    { label: '팬이 보낸 메시지', value: messageToCreator },
  ].filter(({ value }) => value?.trim());

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (!next && rejecting.current) return;
      if (next) {
        reject.reset();
        setConfirming(false);
        onFeedback('');
      }
      setOpen(next);
    }}>
      <DialogTrigger asChild>
        <button
          type='button'
          className='group grid h-16 w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-2 px-3 text-left transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:gap-4 sm:px-4'
        >
          <ProfileAvatar src={fan.profileImage} size={36} />
          <span className='min-w-0'>
            <MemberNickname nickname={fan.nickname} role={fan.role} truncate className='font-bold' />
            <span className='block truncate text-xs text-muted-foreground'>
              받는 분 · {nickname?.trim() || '미입력'}
            </span>
          </span>
          <time dateTime={createdAt} className='whitespace-nowrap text-xs text-muted-foreground tabular-nums'>
            {rowTimeFormat.format(requestDate)}
          </time>
          <ChevronRight aria-hidden='true' className='size-4 text-muted-foreground group-hover:text-primary' />
        </button>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        {...(!confirming && { 'aria-describedby': undefined })}
        aria-busy={reject.isPending}
        className='grid max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-2xl border border-border p-0 ring-0 sm:max-w-lg'
      >
        <header className='flex items-center gap-3 border-b border-border bg-primary/10 px-5 py-5 sm:px-6'>
          <ProfileAvatar src={fan.profileImage} size={44} />
          <div className='min-w-0 flex-1'>
            <DialogTitle className='wrap-anywhere text-lg leading-snug font-bold'>
              {confirming ? '이 요청을 거절할까요?' : (
                <><MemberNickname nickname={fan.nickname} role={fan.role} /> 님에게 받은 요청</>
              )}
            </DialogTitle>
            <time
              dateTime={createdAt}
              className='mt-1 block text-sm text-muted-foreground'
            >
              {requestTimeFormat.format(requestDate)}
            </time>
          </div>
          <Badge variant='outline' className='shrink-0 border-primary/40 text-primary'>{display.label}</Badge>
        </header>
        <div
          role='region'
          aria-label='요청 상세 내용'
          tabIndex={0}
          className='min-h-0 overflow-y-auto overscroll-contain px-4 py-4 focus-visible:-outline-offset-2 sm:px-6'
        >
          {confirming ? (
            <div className='space-y-3'>
              <DialogDescription className='rounded-lg border border-border bg-background px-3 py-2.5 leading-relaxed'>
                팬에게는 거절 여부가 표시되지 않습니다.
              </DialogDescription>
              {reject.isError && <p role='alert' className='text-sm text-destructive'>사인 요청을 거절하지 못했습니다. 다시 시도해 주세요.</p>}
            </div>
          ) : fields.length > 0 ? (
            <dl className='divide-y divide-border'>
              {fields.map(({ label, value }) => (
                <div
                  key={label}
                  className='py-4 first:pt-0 last:pb-0'
                >
                  <dt className='text-sm font-bold text-primary'>{label}</dt>
                  <dd className='mt-1.5 text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap text-foreground'>
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className='text-sm text-muted-foreground'>
              추가로 입력한 내용이 없습니다.
            </p>
          )}
        </div>
        <div className='flex flex-wrap justify-end gap-2 border-t border-border px-4 py-3 sm:px-6'>
          {confirming ? (
            <>
              <Button type='button' variant='outline' disabled={reject.isPending} onClick={() => {
                if (rejecting.current) return;
                reject.reset();
                setConfirming(false);
              }}>돌아가기</Button>
              <Button type='button' variant='destructive' disabled={reject.isPending} onClick={() => {
                if (rejecting.current) return;
                rejecting.current = true;
                reject.mutate();
              }}>{reject.isPending ? '거절 중…' : reject.isError ? '다시 시도' : '거절 확인'}</Button>
            </>
          ) : (
            <>
              <DialogClose asChild><Button type='button' variant='outline'>닫기</Button></DialogClose>
              {status === 'PENDING' && (
                <>
                  <Button type='button' variant='outline' className='border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive'
                    onClick={() => setConfirming(true)}>거절</Button>
                  <DialogClose asChild>
                    <Button asChild>
                      <Link href={`/gift?requestId=${request.id}&status=${status}`}>사인 선물</Link>
                    </Button>
                  </DialogClose>
                </>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export const ReceivedSignRequests = (): ReactElement => {
  const [status, setStatus] = useState<RequestStatus>('PENDING');
  const [feedback, setFeedback] = useState<string>('');
  const query = useReceivedRequests(status);
  const groups = new Map<string, ReceivedRequest[]>();

  for (const request of query.data ?? []) {
    const date: string = dateFormat.format(new Date(request.createdAt));
    const group: ReceivedRequest[] | undefined = groups.get(date);
    if (group) group.push(request);
    else groups.set(date, [request]);
  }

  return (
    <>
      <div
        role='group'
        aria-label='요청 상태'
        className='mb-5 flex border-b border-border'
      >
        {requestStatuses.map((option): ReactElement => {
          const { label } = statusDisplay[option];
          const selected: boolean = option === status;
          return (
            <button
              key={option}
              type='button'
              aria-pressed={selected}
              onClick={() => setStatus(option)}
              className={`-mb-px min-h-11 flex-1 cursor-pointer border-b-2 px-4 text-sm font-bold transition-colors hover:text-primary focus-visible:rounded-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:flex-none sm:px-7 ${selected
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground'}`}
            >
              {label}
            </button>
          );
        })}
      </div>
      <p role='status' className='mb-3 text-sm text-primary empty:hidden'>{feedback}</p>
      {query.isPending && (
        <div role='status'>
          <span className='sr-only'>받은 요청을 불러오는 중입니다.</span>
          <div aria-hidden='true' className='p-1 motion-safe:animate-pulse'>
            <div className='mb-2 ml-1 h-4 w-24 rounded bg-muted' />
            <div className='divide-y divide-border overflow-hidden rounded-xl border border-border bg-background/60'>
              {[1, 2, 3].map((row) => (
                <div key={row} className='grid h-16 grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-2 px-3 sm:gap-4 sm:px-4'>
                  <div className='size-9 rounded-full bg-muted' />
                  <div className='space-y-2'>
                    <div className='h-3 w-24 max-w-full rounded bg-muted' />
                    <div className='h-2.5 w-16 max-w-full rounded bg-muted' />
                  </div>
                  <div className='h-3 w-12 rounded bg-muted' />
                  <div className='w-4' />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {query.isLoadingError && (
        <div className='grid justify-items-start gap-3'>
          <p role='alert' className='text-sm text-destructive'>받은 요청을 불러오지 못했습니다.</p>
          <Button type='button' variant='outline' disabled={query.isFetching} onClick={() => void query.refetch()}>
            다시 시도
          </Button>
        </div>
      )}
      {query.data && groups.size === 0 && (
        <div role='status' className='grid min-h-52 place-content-center justify-items-center gap-4 rounded-xl bg-background/60 px-4 py-8 text-center'>
          <span className='grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary'>
            <Inbox aria-hidden='true' className='size-6' />
          </span>
          <p className='text-sm font-bold'>{statusDisplay[status].empty}</p>
        </div>
      )}
      {groups.size > 0 && (
        <div
          role='region'
          aria-label='받은 사인 요청 목록'
          tabIndex={0}
          className='grid max-h-[min(55dvh,36rem)] gap-5 overflow-y-auto overscroll-contain p-1 focus-visible:-outline-offset-2'
        >
          {Array.from(groups, ([date, requests]) => (
            <section key={date}>
              <h3 className='mb-2 px-1 text-xs font-bold text-muted-foreground'>
                {date}
              </h3>
              <ul className='divide-y divide-border overflow-hidden rounded-xl border border-border bg-background/60'>
                {requests.map((request) => (
                  <li key={request.id}>
                    <RequestRow request={request} onFeedback={setFeedback} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
};
