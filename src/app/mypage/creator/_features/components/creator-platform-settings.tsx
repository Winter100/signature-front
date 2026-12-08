import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Check } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';
import { useMemberRequest } from '@/app/_features/hooks/member-request';
import { memberQueryKey } from '@/app/_features/providers/auth-provider';
import {
  CREATOR_PLATFORMS_URL,
  creatorDirectoryKey,
  creatorPlatformsQuery,
} from '@/app/request/_features/creator-directory';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

type PlatformSelection = Readonly<{ lists: readonly number[] }>;

export const CreatorPlatformSettings = ({
  memberId,
}: Readonly<{ memberId: number }>): ReactElement => {
  const memberRequest = useMemberRequest();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<ReadonlySet<number> | null>(null);
  const catalog = useQuery({
    ...creatorPlatformsQuery,
    staleTime: Infinity,
    gcTime: Infinity,
  });
  const selectionKey = [
    ...memberQueryKey,
    'creator-platforms',
    memberId,
  ] as const;
  const selection = useQuery({
    queryKey: selectionKey,
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnMount: 'always',
    queryFn: async ({ signal }): Promise<PlatformSelection> => {
      const { data } = await memberRequest<PlatformSelection>({
        method: 'GET',
        url: `${CREATOR_PLATFORMS_URL}/me`,
        signal,
      });
      return data;
    },
  });
  const available = new Set<number>(catalog.data?.map(({ id }) => id));
  const saved = new Set<number>(selection.data?.lists.filter((id) => available.has(id)));
  const selected: ReadonlySet<number> = draft
    ? new Set([...draft].filter((id) => available.has(id)))
    : saved;
  const hasChanges =
    selected.size !== saved.size || [...selected].some((id) => !saved.has(id));

  const save = useMutation({
    mutationFn: async (data: PlatformSelection): Promise<void> => {
      await memberRequest<void>({
        method: 'PUT',
        url: CREATOR_PLATFORMS_URL,
        data,
      });
    },
    onSuccess: async (_, data): Promise<void> => {
      await queryClient.cancelQueries({ queryKey: selectionKey, exact: true });
      queryClient.setQueryData<PlatformSelection>(selectionKey, (current) =>
        current ? data : undefined,
      );
      setDraft(null);
      void queryClient.invalidateQueries({ queryKey: creatorDirectoryKey });
    },
    onError: async (error: unknown): Promise<void> => {
      if (isAxiosError(error) && (error.response?.status === 400 || error.response?.status === 409)) {
        await Promise.all([catalog.refetch(), selection.refetch()]);
      }
    },
  });

  const isLoading: boolean = catalog.isPending || selection.isPending;
  const hasLoadError: boolean =
    catalog.isError || selection.isError;
  const isBusy: boolean = catalog.isFetching || selection.isFetching || save.isPending;
  const canSave: boolean =
    Boolean(catalog.data?.length) &&
    !hasLoadError &&
    hasChanges &&
    !isBusy;
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (canSave) save.mutate({ lists: [...selected] });
  };

  return (
    <Card className='rounded-xl bg-background'>
      <form
        onSubmit={submit}
        aria-labelledby='creator-platform-label'
        className='grid min-w-0 gap-3'
      >
        <div className='grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-3'>
          <div className='flex min-w-0 flex-wrap items-start gap-x-4 gap-y-2'>
            <span
              id='creator-platform-label'
              className='flex h-7 w-16 shrink-0 items-center font-display text-sm'
            >
              플랫폼
            </span>
            {hasLoadError ? (
              <div className='flex flex-wrap items-center gap-2'>
                <p role='alert' className='text-sm text-destructive'>
                  플랫폼 설정을 불러오지 못했습니다.
                </p>
                <Button
                  type='button'
                  size='sm'
                  variant='outline'
                  disabled={catalog.isFetching || selection.isFetching}
                  onClick={() => {
                    if (catalog.isError) void catalog.refetch();
                    if (selection.isError) void selection.refetch();
                  }}
                >
                  다시 시도
                </Button>
              </div>
            ) : isLoading ? (
              <div role='status' className='flex gap-2'>
                <span className='sr-only'>
                  플랫폼 설정을 불러오는 중입니다.
                </span>
                <span
                  aria-hidden='true'
                  className='h-7 w-14 rounded-md bg-muted motion-safe:animate-pulse'
                />
                <span
                  aria-hidden='true'
                  className='h-7 w-16 rounded-md bg-muted motion-safe:animate-pulse'
                />
              </div>
            ) : catalog.data?.length === 0 ? (
              <p role='status' className='text-sm text-muted-foreground'>
                선택 가능한 플랫폼 목록이 없습니다.
              </p>
            ) : catalog.data && (
              <div
                role='group'
                aria-labelledby='creator-platform-label'
                className='flex min-w-0 flex-1 flex-wrap gap-2'
              >
                {catalog.data.map(({ id, value }) => (
                  <button
                    key={id}
                    type='button'
                    aria-pressed={selected.has(id)}
                    disabled={isBusy}
                    className='inline-flex min-h-7 max-w-full items-center gap-1.5 rounded-md border border-border bg-muted px-2.5 py-1 text-left text-xs text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60 aria-pressed:border-primary/70 aria-pressed:bg-accent aria-pressed:text-accent-foreground'
                    onClick={() => {
                      save.reset();
                      const next = new Set(selected);
                      if (next.has(id)) next.delete(id);
                      else next.add(id);
                      setDraft(next);
                    }}
                  >
                    {selected.has(id) && (
                      <Check
                        aria-hidden='true'
                        className='size-3 shrink-0 text-primary'
                      />
                    )}
                    <span className='wrap-anywhere'>{value}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <Button
            type='submit'
            size='sm'
            variant='outline'
            className='border-primary/30 bg-primary/15 text-primary hover:bg-primary/25 hover:text-primary'
            disabled={!canSave}
          >
            {save.isPending ? '저장 중…' : '저장'}
          </Button>
        </div>
        {save.isError && (
          <p role='alert' className='text-sm text-destructive'>
            플랫폼을 저장하지 못했습니다. 다시 시도해 주세요.
          </p>
        )}
      </form>
    </Card>
  );
};
