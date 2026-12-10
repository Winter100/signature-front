'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  maxCreatorNameLength,
  maxIntroductionLength,
  useCreatorRequest,
  type CreatorApplicationRequest,
} from './use-creator-request';

type CreatorApplicationFormProps = Readonly<{
  apply: (request: CreatorApplicationRequest) => Promise<void>;
  focusName: boolean;
  busy: boolean;
  isSubmitting: boolean;
  hasSubmitError: boolean;
  resetSubmit: () => void;
}>;

export const CreatorApplicationForm = ({
  apply,
  focusName,
  busy,
  isSubmitting,
  hasSubmitError,
  resetSubmit,
}: CreatorApplicationFormProps): ReactElement => {
  const [preview, setPreview] = useState<CreatorApplicationRequest | null>(null);
  const [introduction, setIntroduction] = useState<string>('');
  const confirming = useRef<boolean>(false);
  const submitButton = useRef<HTMLButtonElement>(null);
  const disabled: boolean = busy || preview !== null;
  const {
    editField,
    errors,
    submit,
    nameInput,
    urlInput,
    emailInput,
    introductionInput,
  } = useCreatorRequest((request): void => {
    if (disabled) return;
    resetSubmit();
    setPreview(request);
  });
  const nameMissing: boolean = errors.creatorName === true;
  const urlMissing: boolean = errors.channelUrl === true;

  const confirm = async (): Promise<void> => {
    if (!preview || busy || confirming.current) return;
    confirming.current = true;
    try {
      await apply(preview);
    } catch {
      // The mutation renders the error in the confirmation dialog.
    } finally {
      confirming.current = false;
    }
  };

  const dismiss = (): void => {
    if (!busy && !confirming.current) setPreview(null);
  };

  useEffect(() => {
    if (focusName) nameInput.current?.focus();
  }, [focusName, nameInput]);

  return (
    <>
      <form
        noValidate
        onSubmit={submit}
        aria-busy={busy}
        className='grid w-full gap-4 rounded-xl border border-border bg-background p-4 text-xs'
      >
        <div className='grid gap-2'>
          <Label htmlFor='application-creator-name' className={`text-xs font-bold ${nameMissing ? 'text-destructive' : ''}`}>
            크리에이터 이름
          </Label>
          <Input
            ref={nameInput}
            className='px-3 py-2 text-sm'
            id='application-creator-name'
            required
            maxLength={maxCreatorNameLength}
            disabled={disabled}
            onChange={() => editField('creatorName')}
            aria-invalid={Boolean(errors.creatorName)}
            aria-describedby={
              errors.creatorName && !nameMissing ? 'application-name-hint application-name-error' : 'application-name-hint'
            }
          />
          <p id='application-name-hint' className='text-xs leading-relaxed text-muted-foreground'>
            승인되면 신청한 이름으로 닉네임이 변경되고 인증마크가 부여됩니다.
            승인 후에는 닉네임을 직접 변경할 수 없으며, 프로필 이미지만 변경할 수 있습니다.
          </p>
          {errors.creatorName && !nameMissing && (
            <p
              id='application-name-error'
              role='alert'
              className='text-destructive'
            >
              {errors.creatorName}
            </p>
          )}
        </div>
        <div className='grid gap-2'>
          <Label htmlFor='application-channel-url' className={`text-xs font-bold ${urlMissing ? 'text-destructive' : ''}`}>
            대표 주소
          </Label>
          <Input
            ref={urlInput}
            className='px-3 py-2 text-sm'
            id='application-channel-url'
            type='url'
            required
            disabled={disabled}
            onChange={() => editField('channelUrl')}
            placeholder='https://'
            aria-invalid={Boolean(errors.channelUrl)}
            aria-describedby={
              errors.channelUrl && !urlMissing
                ? 'application-url-hint application-url-error'
                : 'application-url-hint'
            }
          />
          <p id='application-url-hint' className='text-muted-foreground'>
            대표 활동 채널이나 프로필 URL을 입력해 주세요.
          </p>
          {errors.channelUrl && !urlMissing && (
            <p
              id='application-url-error'
              role='alert'
              className='text-destructive'
            >
              {errors.channelUrl}
            </p>
          )}
        </div>
        <div className='grid gap-2'>
          <Label htmlFor='application-contact-email' className='text-xs font-bold'>
            연락받을 이메일 (선택)
          </Label>
          <Input
            ref={emailInput}
            className='px-3 py-2 text-sm'
            id='application-contact-email'
            name='contactEmail'
            type='email'
            autoComplete='email'
            disabled={disabled}
            onChange={() => editField('contactEmail')}
            aria-invalid={Boolean(errors.contactEmail)}
            aria-describedby={
              errors.contactEmail ? 'application-email-error' : undefined
            }
          />
          {errors.contactEmail && (
            <p
              id='application-email-error'
              role='alert'
              className='text-destructive'
            >
              {errors.contactEmail}
            </p>
          )}
        </div>
        <div className='grid gap-2'>
          <Label htmlFor='application-introduction' className='text-xs font-bold'>크리에이터 소개 (선택)</Label>
          <Textarea ref={introductionInput} id='application-introduction'
            className='h-36 resize-none overflow-y-auto px-3 py-2 text-sm'
            value={introduction} maxLength={maxIntroductionLength} disabled={disabled}
            aria-invalid={Boolean(errors.introduction)}
            aria-describedby={errors.introduction
              ? 'application-introduction-hint application-introduction-count application-introduction-error'
              : 'application-introduction-hint application-introduction-count'}
            onChange={(event) => {
              setIntroduction(event.currentTarget.value);
              editField('introduction');
            }} />
          <div className='flex flex-wrap justify-between gap-2 text-xs text-muted-foreground'>
            <p id='application-introduction-hint'>어느 플랫폼에서 어떤 방송을 주로 하는지 소개해 주세요.</p>
            <span id='application-introduction-count' className='ml-auto tabular-nums'>{introduction.length}/{maxIntroductionLength}</span>
          </div>
          {errors.introduction && <p id='application-introduction-error' role='alert' className='text-destructive'>{errors.introduction}</p>}
        </div>
        <div className='flex justify-end border-t border-border pt-3'>
          <Button ref={submitButton} type='submit' size='sm' disabled={disabled}>
            신청하기
          </Button>
        </div>
      </form>
      <Dialog open={preview !== null} onOpenChange={(open) => { if (!open) dismiss(); }}>
        <DialogContent aria-busy={busy} showCloseButton={false}
          className='max-h-[calc(100dvh-2rem)] overflow-y-auto text-xs sm:max-w-lg'
          onCloseAutoFocus={(event) => { event.preventDefault(); submitButton.current?.focus(); }}>
          <DialogTitle className='text-base'>이대로 크리에이터 신청을 제출할까요?</DialogTitle>
          <DialogDescription className='text-xs'>확인을 누르면 아래 내용으로 신청합니다.</DialogDescription>
          {preview && (
            <dl className='divide-y divide-border rounded-lg border border-border bg-background px-3'>
              {[
                ['크리에이터 이름', preview.name],
                ['대표 주소', preview.homepage],
                ['연락받을 이메일', preview.email],
                ['크리에이터 소개', preview.introduction],
              ].map(([label, value]) => (
                <div key={label} className='py-2.5'>
                  <dt className='text-xs text-muted-foreground'>{label}</dt>
                  <dd className='mt-1 whitespace-pre-wrap wrap-anywhere'>{value ?? '미입력'}</dd>
                </div>
              ))}
            </dl>
          )}
          {hasSubmitError && <p role='alert' className='text-destructive'>신청을 완료하지 못했습니다. 다시 시도해 주세요.</p>}
          <div className='flex justify-end gap-2'>
            <Button type='button' size='sm' variant='outline' disabled={busy} onClick={dismiss}>돌아가기</Button>
            <Button type='button' size='sm' disabled={busy} onClick={() => void confirm()}>{isSubmitting ? '신청 중…' : '확인'}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
