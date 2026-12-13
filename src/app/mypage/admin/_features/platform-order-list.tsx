import type { ReactElement } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import type { CreatorPlatform } from '@/app/request/_features/creator-directory';
import { PlatformMark } from '@/app/request/_features/components/platform-mark';
import { Button } from '@/components/ui/button';
import type { PlatformEditor } from './platform-editor-dialog';

export const PlatformOrderList = ({ platforms, busy, dirty, onMove, onEdit }: Readonly<{
  platforms: readonly CreatorPlatform[];
  busy: boolean;
  dirty: boolean;
  onMove: (index: number, offset: -1 | 1) => void;
  onEdit: (editor: PlatformEditor) => void;
}>): ReactElement => (
  <ol
    aria-label='플랫폼 표시 순서'
    className='divide-y divide-border rounded-xl border border-border'
  >
    {platforms.map((platform, index) => (
      <li
        key={platform.id}
        className='flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-2.5'
      >
        <div className='flex min-w-0 items-center gap-3'>
          <span className='w-6 shrink-0 text-right text-xs tabular-nums text-muted-foreground'>
            {index + 1}
          </span>
          <span aria-hidden='true' className='grid size-6 shrink-0 place-items-center'>
            <PlatformMark imageUrl={platform.imageUrl} className='size-6' />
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
            onClick={() => onMove(index, -1)}
          >
            <ArrowUp aria-hidden='true' />
          </Button>
          <Button
            type='button'
            size='sm'
            variant='ghost'
            aria-label={`${platform.value} 아래로 이동`}
            disabled={busy || index === platforms.length - 1}
            onClick={() => onMove(index, 1)}
          >
            <ArrowDown aria-hidden='true' />
          </Button>
          <Button
            type='button'
            size='sm'
            variant='ghost'
            disabled={busy || dirty}
            onClick={() => onEdit({ action: 'rename', platform })}
          >
            수정
          </Button>
          <Button type='button' size='sm' variant='ghost' disabled={busy || dirty}
            aria-label={`${platform.value} 로고 설정`}
            onClick={() => onEdit({ action: 'mark', platform })}>
            로고 설정
          </Button>
          <Button
            type='button'
            size='sm'
            variant='ghost'
            className='text-destructive'
            disabled={busy || dirty}
            onClick={() => onEdit({ action: 'delete', platform })}
          >
            삭제
          </Button>
        </div>
      </li>
    ))}
  </ol>
);
