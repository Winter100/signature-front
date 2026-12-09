'use client';

import { Skeleton } from '@/components/ui/skeleton';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { ArrowDown, ArrowUp, Inbox, Plus } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';
import { useMemberRequest } from '@/app/_features/hooks/member-request';
import {
  memberQueryKey,
  useAuthSession,
} from '@/app/_features/providers/auth-provider';
import {
  creatorDirectoryKey,
  creatorPlatformsQuery,
  type CreatorPlatform,
} from '@/app/request/_features/creator-directory';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const platformApi = '/api/v1/admin/platforms';
type OrderDraft = Readonly<{
  expected: readonly number[];
  ids: readonly number[];
}>;
type Editor =
  | Readonly<{ action: 'add' }>
  | Readonly<{ action: 'rename' | 'delete'; platform: CreatorPlatform }>;
type Change =
  | Readonly<{ action: 'add'; value: string }>
  | Readonly<{ action: 'rename'; id: number; value: string }>
  | Readonly<{ action: 'delete'; id: number }>
  | Readonly<{ action: 'order'; draft: OrderDraft }>;

export const AdminPlatforms = (): ReactElement => {
  const { session } = useAuthSession();
  const memberRequest = useMemberRequest();
  const queryClient = useQueryClient();
  const queryKey = [
    ...memberQueryKey,
    'admin-platforms',
    session?.simpleMember.id,
  ] as const;
  const [draft, setDraft] = useState<OrderDraft | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [value, setValue] = useState<string>('');
  const [feedback, setFeedback] = useState<string>('');
  const [error, setError] = useState<string>('');
  const catalog = useQuery({
    queryKey,
    enabled: session?.simpleMember.role === 'ADMIN',
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
    retry: false,
    queryFn: async ({ signal }): Promise<readonly CreatorPlatform[]> => {
      const { data } = await memberRequest<readonly CreatorPlatform[]>({
        method: 'GET',
        url: platformApi,
        signal,
      });
      return data;
    },
  });

  const mutation = useMutation({
    retry: false,
    mutationFn: async (change: Change): Promise<void> => {
      switch (change.action) {
        case 'add':
          await memberRequest({
            method: 'POST',
            url: platformApi,
            data: { value: change.value },
          });
          break;
        case 'rename':
          await memberRequest({
            method: 'PUT',
            url: `${platformApi}/${change.id}`,
            data: { value: change.value },
          });
          break;
        case 'delete':
          await memberRequest({
            method: 'DELETE',
            url: `${platformApi}/${change.id}`,
          });
          break;
        case 'order':
          await memberRequest({
            method: 'PUT',
            url: `${platformApi}/order`,
            data: {
              expectedPlatformIds: change.draft.expected,
              platformIds: change.draft.ids,
            },
          });
          break;
      }
    },
    onSuccess: async (_data, change): Promise<void> => {
      setError('');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey, exact: true }),
        queryClient.invalidateQueries({
          queryKey: creatorPlatformsQuery.queryKey,
        }),
        queryClient.invalidateQueries({ queryKey: creatorDirectoryKey }),
        queryClient.invalidateQueries({
          queryKey: [...memberQueryKey, 'creator-platforms'],
        }),
      ]);
      setEditor(null);
      setDraft(null);
      setFeedback(
        {
          add: '플랫폼을 추가했습니다.',
          rename: '플랫폼 이름을 수정했습니다.',
          delete: '플랫폼과 크리에이터의 등록 내역을 제거했습니다.',
          order: '플랫폼 순서를 저장했습니다.',
        }[change.action],
      );
    },
    onError: async (failure: unknown, change): Promise<void> => {
      const status: number | undefined = isAxiosError(failure)
        ? failure.response?.status
        : undefined;
      if (status === 409 && change.action === 'order') {
        setDraft(null);
        await catalog.refetch();
        setError(
          '플랫폼 목록이 바뀌어 최신 순서를 불러왔습니다. 순서를 다시 조정해 주세요.',
        );
      } else if (
        status === 409 &&
        (change.action === 'add' || change.action === 'rename')
      ) {
        setError('이미 등록된 플랫폼 이름입니다.');
      } else {
        setError('플랫폼 변경을 저장하지 못했습니다. 다시 시도해 주세요.');
      }
    },
  });

  const saved: readonly CreatorPlatform[] = catalog.data ?? [];
  const savedIds: readonly number[] = saved.map(({ id }) => id);
  const ids: readonly number[] = draft?.ids ?? savedIds;
  const byId = new Map(
    saved.map((platform) => [platform.id, platform] as const),
  );
  const displayed: CreatorPlatform[] = ids.flatMap(
    (id: number): CreatorPlatform[] => {
      const platform = byId.get(id);
      return platform ? [platform] : [];
    },
  );
  const dirty: boolean = Boolean(
    draft && ids.some((id, position) => id !== draft.expected[position]),
  );
  const busy: boolean = catalog.isFetching || mutation.isPending;
  const actionLabel: string =
    editor?.action === 'delete'
      ? '삭제'
      : editor?.action === 'rename'
        ? '수정'
        : '추가';

  const openEditor = (next: Editor): void => {
    setError('');
    setFeedback('');
    setValue(next.action === 'rename' ? next.platform.value : '');
    setEditor(next);
  };

  const move = (from: number, offset: -1 | 1): void => {
    const to: number = from + offset;
    if (to < 0 || to >= ids.length) return;
    const next: number[] = [...ids];
    [next[from], next[to]] = [next[to], next[from]];
    setError('');
    setFeedback('');
    setDraft({ expected: draft?.expected ?? savedIds, ids: next });
  };

  const submitEditor = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!editor || busy) return;
    const name: string = value.trim();
    setError('');
    if (editor.action === 'delete')
      mutation.mutate({ action: 'delete', id: editor.platform.id });
    else if (name) {
      mutation.mutate(
        editor.action === 'add'
          ? { action: 'add', value: name }
          : { action: 'rename', id: editor.platform.id, value: name },
      );
    }
  };

  return (
    <div aria-busy={busy} className='space-y-4'>
      <div className='flex flex-wrap justify-between gap-2'>
        <Button
          type='button'
          size='sm'
          disabled={busy || dirty || catalog.isError}
          onClick={() => openEditor({ action: 'add' })}
        >
          <Plus aria-hidden='true' /> 플랫폼 추가
        </Button>
        {dirty && (
          <div className='flex gap-2'>
            <Button
              type='button'
              size='sm'
              variant='outline'
              disabled={busy}
              onClick={() => {
                setDraft(null);
                setError('');
              }}
            >
              취소
            </Button>
            <Button
              type='button'
              size='sm'
              disabled={busy}
              onClick={() => {
                if (draft) {
                  setError('');
                  mutation.mutate({ action: 'order', draft });
                }
              }}
            >
              순서 저장
            </Button>
          </div>
        )}
      </div>
      {catalog.isPending ? (
        <div
          role='status'
          aria-label='플랫폼을 불러오는 중입니다.'
          className='divide-y divide-border rounded-xl border border-border'
        >
          {[1, 2, 3].map((item: number) => (
            <div
              key={item}
              className='flex items-center justify-between gap-3 px-3 py-2.5'
            >
              <Skeleton className='h-4 w-24' />
              <Skeleton className='h-7 w-24 rounded-md' />
            </div>
          ))}
        </div>
      ) : catalog.isError ? (
        <div className='space-y-2'>
          <p role='alert' className='text-sm text-destructive'>
            플랫폼을 불러오지 못했습니다.
          </p>
          <Button
            type='button'
            size='sm'
            variant='outline'
            disabled={busy}
            onClick={() => void catalog.refetch()}
          >
            다시 시도
          </Button>
        </div>
      ) : displayed.length === 0 ? (
        <div
          role='status'
          className='grid min-h-52 place-content-center justify-items-center gap-3 rounded-xl bg-background/60 px-4 py-8'
        >
          <Inbox aria-hidden='true' className='size-6 text-primary' />
          <p className='text-sm font-bold'>등록된 플랫폼이 없습니다.</p>
        </div>
      ) : (
        <ol
          aria-label='플랫폼 표시 순서'
          className='divide-y divide-border rounded-xl border border-border'
        >
          {displayed.map((platform, index) => (
            <li
              key={platform.id}
              className='flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-2.5'
            >
              <div className='flex min-w-0 items-baseline gap-3'>
                <span className='text-xs tabular-nums text-muted-foreground'>
                  {index + 1}
                </span>
                <span className='min-w-0 wrap-anywhere text-sm font-semibold'>
                  {platform.value}
                </span>
              </div>
              <div className='flex flex-wrap gap-1'>
                <Button
                  type='button'
                  size='sm'
                  variant='ghost'
                  aria-label={`${platform.value} 위로 이동`}
                  disabled={busy || index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp aria-hidden='true' />
                </Button>
                <Button
                  type='button'
                  size='sm'
                  variant='ghost'
                  aria-label={`${platform.value} 아래로 이동`}
                  disabled={busy || index === displayed.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown aria-hidden='true' />
                </Button>
                <Button
                  type='button'
                  size='sm'
                  variant='ghost'
                  disabled={busy || dirty}
                  onClick={() => openEditor({ action: 'rename', platform })}
                >
                  수정
                </Button>
                <Button
                  type='button'
                  size='sm'
                  variant='ghost'
                  className='text-destructive'
                  disabled={busy || dirty}
                  onClick={() => openEditor({ action: 'delete', platform })}
                >
                  삭제
                </Button>
              </div>
            </li>
          ))}
        </ol>
      )}
      {error && !editor && (
        <p role='alert' className='text-sm text-destructive'>
          {error}
        </p>
      )}
      <p role='status' className='text-sm text-primary empty:hidden'>
        {feedback}
      </p>
      <Dialog
        open={editor !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setEditor(null);
        }}
      >
        <DialogContent showCloseButton={!busy}>
          <DialogTitle>플랫폼 {actionLabel}</DialogTitle>
          <DialogDescription>
            {editor?.action === 'delete'
              ? `${editor.platform.value} 플랫폼을 삭제하면 크리에이터의 등록 목록에서도 제거됩니다.`
              : '플랫폼 이름을 입력해 주세요.'}
          </DialogDescription>
          <form onSubmit={submitEditor} className='space-y-4'>
            {editor?.action !== 'delete' && (
              <div className='space-y-2'>
                <Input
                  id='admin-platform-name'
                  maxLength={255}
                  value={value}
                  disabled={busy}
                  onChange={(event) => {
                    setValue(event.target.value);
                    setError('');
                  }}
                />
              </div>
            )}
            {error && (
              <p role='alert' className='text-sm text-destructive'>
                {error}
              </p>
            )}
            <div className='flex justify-end gap-2'>
              <Button
                type='button'
                variant='outline'
                disabled={busy}
                onClick={() => setEditor(null)}
              >
                취소
              </Button>
              <Button
                type='submit'
                variant={
                  editor?.action === 'delete' ? 'destructive' : 'default'
                }
                disabled={
                  busy || (editor?.action !== 'delete' && !value.trim())
                }
              >
                {busy ? '처리 중…' : actionLabel}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
