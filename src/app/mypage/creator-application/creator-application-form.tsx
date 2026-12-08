'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  useCreatorRequest,
  type CreatorApplicationRequest,
} from './use-creator-request';

type CreatorApplicationFormProps = Readonly<{
  apply: (request: CreatorApplicationRequest) => Promise<void>;
  focusName: boolean;
  isSubmitting: boolean;
  hasSubmitError: boolean;
}>;

export const CreatorApplicationForm = ({
  apply,
  focusName,
  isSubmitting,
  hasSubmitError,
}: CreatorApplicationFormProps): React.ReactNode => {
  const {
    editField,
    errors,
    submit,
    nameInput,
    urlInput,
    emailInput,
  } = useCreatorRequest(apply);

  useEffect(() => {
    if (focusName) nameInput.current?.focus();
  }, [focusName, nameInput]);

  return (
    <form
      noValidate
      onSubmit={submit}
      aria-busy={isSubmitting}
      className='grid w-full gap-5 text-sm rounded-xl border border-border bg-background p-4 sm:p-5'
    >
      <div className='grid gap-2'>
        <Label htmlFor='application-creator-name' className='font-bold'>
          크리에이터 이름
        </Label>
        <Input
          ref={nameInput}
          id='application-creator-name'
          required
          disabled={isSubmitting}
          onChange={() => editField('creatorName')}
          aria-invalid={Boolean(errors.creatorName)}
          aria-describedby={
            errors.creatorName ? 'application-name-error' : undefined
          }
        />
        {errors.creatorName && (
          <p
            id='application-name-error'
            role='alert'
            className='text-sm text-destructive'
          >
            {errors.creatorName}
          </p>
        )}
      </div>
      <div className='grid gap-2'>
        <Label htmlFor='application-channel-url' className='font-bold'>
          대표 주소
        </Label>
        <Input
          ref={urlInput}
          id='application-channel-url'
          type='url'
          required
          disabled={isSubmitting}
          onChange={() => editField('channelUrl')}
          placeholder='https://'
          aria-invalid={Boolean(errors.channelUrl)}
          aria-describedby={
            errors.channelUrl
              ? 'application-url-hint application-url-error'
              : 'application-url-hint'
          }
        />
        <p id='application-url-hint' className='text-sm text-muted-foreground'>
          대표 활동 채널이나 프로필 URL을 입력해 주세요.
        </p>
        {errors.channelUrl && (
          <p
            id='application-url-error'
            role='alert'
            className='text-sm text-destructive'
          >
            {errors.channelUrl}
          </p>
        )}
      </div>
      <div className='grid gap-2'>
        <Label htmlFor='application-contact-email' className='font-bold'>
          연락받을 이메일 (선택)
        </Label>
        <Input
          ref={emailInput}
          id='application-contact-email'
          name='contactEmail'
          type='email'
          autoComplete='email'
          disabled={isSubmitting}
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
            className='text-sm text-destructive'
          >
            {errors.contactEmail}
          </p>
        )}
      </div>
      <div className='flex justify-end border-t border-border pt-4'>
        <Button type='submit' disabled={isSubmitting}>
          {isSubmitting ? '신청 중…' : '신청하기'}
        </Button>
      </div>
      {hasSubmitError && (
        <p role='alert' className='text-sm text-destructive'>
          신청을 완료하지 못했습니다. 다시 시도해 주세요.
        </p>
      )}
    </form>
  );
};
