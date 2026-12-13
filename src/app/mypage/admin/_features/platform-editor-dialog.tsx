import { useRef, type ChangeEvent, type FormEvent, type ReactElement } from 'react';
import { ImageIcon, Upload } from 'lucide-react';
import type { CreatorPlatform } from '@/app/request/_features/creator-directory';
import { PlatformMark } from '@/app/request/_features/components/platform-mark';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

export const markTypes: readonly string[] = ['image/png', 'image/jpeg'];
export type PlatformEditor =
  | Readonly<{ action: 'add' }>
  | Readonly<{ action: 'rename' | 'delete' | 'mark' | 'remove-mark'; platform: CreatorPlatform }>;
export type PlatformMarkDraft = Readonly<{ file: File; preview: string }>;

export const PlatformEditorDialog = ({
  editor, busy, value, mark, error, onNameChange, onSelectMark, onRemoveMark, onClose, onSubmit,
}: Readonly<{
  editor: PlatformEditor | null;
  busy: boolean;
  value: string;
  mark: PlatformMarkDraft | null;
  error: string;
  onNameChange: (value: string) => void;
  onSelectMark: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemoveMark: (platform: CreatorPlatform) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}>): ReactElement => {
  const logoInput = useRef<HTMLInputElement>(null);
  const actionLabel: string = editor?.action === 'mark' ? '저장'
    : editor?.action === 'delete' || editor?.action === 'remove-mark' ? '삭제'
      : editor?.action === 'rename' ? '수정' : '추가';
  const removing: boolean = editor?.action === 'delete' || editor?.action === 'remove-mark';
  const editingName: boolean = editor?.action === 'add' || editor?.action === 'rename';

  return (
    <Dialog
      open={editor !== null}
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent showCloseButton={!busy}>
        <DialogTitle>{editor?.action === 'mark' ? '플랫폼 로고 설정'
          : editor?.action === 'remove-mark' ? '플랫폼 로고 삭제' : `플랫폼 ${actionLabel}`}</DialogTitle>
        <DialogDescription>
          {editor?.action === 'delete'
            ? `${editor.platform.value} 플랫폼을 삭제하면 크리에이터의 등록 목록에서도 제거됩니다.`
            : editor?.action === 'remove-mark' ? `${editor.platform.value} 로고를 삭제할까요?`
              : editor?.action === 'mark' ? `${editor.platform.value}에 표시할 이미지를 선택해 주세요.`
                : '플랫폼 이름을 입력해 주세요.'}
        </DialogDescription>
        <form onSubmit={onSubmit} className='space-y-4'>
          {editingName && (
            <div className='space-y-2'>
              <Input
                id='admin-platform-name'
                maxLength={255}
                value={value}
                disabled={busy}
                onChange={(event) => onNameChange(event.target.value)}
              />
            </div>
          )}
          {editor?.action === 'mark' && (
            <div className='grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl border border-border bg-background p-3'>
              <div aria-hidden='true' className='grid size-16 shrink-0 place-items-center rounded-lg border border-border bg-muted p-2.5'>
                {mark || editor.platform.imageUrl
                  ? <PlatformMark imageUrl={mark?.preview ?? editor.platform.imageUrl} className='size-10' />
                  : <ImageIcon className='size-5 text-muted-foreground' />}
              </div>
              <div className='min-w-0 space-y-1.5'>
                <p className='truncate text-sm font-semibold' title={mark?.file.name}>
                  {mark?.file.name ?? (editor.platform.imageUrl ? '현재 로고' : '등록된 로고 없음')}
                </p>
                <input ref={logoInput} id='admin-platform-mark' type='file' accept={markTypes.join(',')}
                  aria-label='로고 이미지' hidden disabled={busy} onChange={onSelectMark} />
                <p id='admin-platform-mark-hint' className='text-xs text-muted-foreground'>PNG 또는 JPEG · 최대 512 KB</p>
                <Button type='button' size='sm' variant='outline' disabled={busy}
                  aria-describedby='admin-platform-mark-hint' onClick={() => logoInput.current?.click()}>
                  <Upload aria-hidden='true' /> {mark ? '다른 파일 선택' : '파일 선택'}
                </Button>
              </div>
            </div>
          )}
          {error && (
            <p role='alert' className='text-sm text-destructive'>
              {error}
            </p>
          )}
          <div className='flex flex-wrap justify-end gap-2'>
            {editor?.action === 'mark' && editor.platform.imageUrl && (
              <Button type='button' variant='ghost' className='mr-auto text-destructive' disabled={busy}
                onClick={() => onRemoveMark(editor.platform)}>
                로고 삭제
              </Button>
            )}
            <Button
              type='button'
              variant='outline'
              disabled={busy}
              onClick={onClose}
            >
              취소
            </Button>
            <Button
              type='submit'
              variant={
                removing ? 'destructive' : 'default'
              }
              disabled={
                busy || (editingName && !value.trim()) || (editor?.action === 'mark' && !mark)
              }
            >
              {busy ? '처리 중…' : actionLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
