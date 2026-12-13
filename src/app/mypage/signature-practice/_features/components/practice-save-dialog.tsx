import Image from 'next/image';
import type { ReactElement, RefObject } from 'react';
import {
  signatureHeight,
  signatureWidth,
} from '@/app/_features/signature-recording';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';

export const PracticeSaveDialog = ({
  preview,
  representative,
  pending,
  failed,
  registerButton,
  setRepresentative,
  closePreview,
  confirmRegistration,
}: Readonly<{
  preview: Readonly<{
    image: string;
    draft: Readonly<{ title: string | null; description: string | null }>;
  }> | null;
  representative: boolean;
  pending: boolean;
  failed: boolean;
  registerButton: RefObject<HTMLButtonElement | null>;
  setRepresentative: (value: boolean) => void;
  closePreview: () => void;
  confirmRegistration: () => void;
}>): ReactElement => (
  <Dialog
    open={preview !== null}
    onOpenChange={(open) => {
      if (!open) closePreview();
    }}
  >
    <DialogContent
      aria-busy={pending}
      showCloseButton={false}
      className='max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg'
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        registerButton.current?.focus();
      }}
    >
      <DialogTitle>이대로 사인을 저장할까요?</DialogTitle>
      <DialogDescription>
        확인을 누르면 아래 내용으로 등록됩니다.
      </DialogDescription>
      {preview && (
        <>
          <Image
            src={preview.image}
            alt='저장할 사인'
            width={signatureWidth}
            height={signatureHeight}
            unoptimized
            className='block h-auto w-full rounded-lg border border-border bg-white object-contain'
          />
          <dl className='grid gap-3 rounded-lg border border-border bg-background p-3'>
            <div>
              <dt className='text-xs text-muted-foreground'>제목</dt>
              <dd className='mt-1 wrap-anywhere'>
                {preview.draft.title ?? '미입력'}
              </dd>
            </div>
            <div>
              <dt className='text-xs text-muted-foreground'>설명</dt>
              <dd className='mt-1 whitespace-pre-wrap wrap-anywhere'>
                {preview.draft.description || '미입력'}
              </dd>
            </div>
          </dl>
          <div className='flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2.5'>
            <label
              htmlFor='practice-representative'
              className='min-w-0 font-medium'
            >
              대표 사인으로 등록
            </label>
            <Switch
              id='practice-representative'
              checked={representative}
              disabled={pending}
              onCheckedChange={setRepresentative}
            />
          </div>
        </>
      )}
      {failed && (
        <p role='alert' className='text-sm text-destructive'>
          사인을 등록하지 못했습니다. 다시 시도해 주세요.
        </p>
      )}
      <div className='flex justify-end gap-2'>
        <Button
          type='button'
          variant='outline'
          disabled={pending}
          onClick={closePreview}
        >
          돌아가기
        </Button>
        <Button
          type='button'
          disabled={pending || !preview}
          onClick={confirmRegistration}
        >
          {pending ? '등록 중…' : '확인'}
        </Button>
      </div>
    </DialogContent>
  </Dialog>
);
