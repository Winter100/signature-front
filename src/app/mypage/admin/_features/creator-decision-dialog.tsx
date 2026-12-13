import type { FormEvent, ReactElement } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { decisionReasonLimit } from './creator-applications';

export const CreatorDecisionDialog = ({
  open, action, name, reason, locked, error, onReasonChange, onClose, onCancel, onSubmit,
}: Readonly<{
  open: boolean;
  action: string;
  name: string;
  reason: string;
  locked: boolean;
  error: string;
  onReasonChange: (reason: string) => void;
  onClose: () => void;
  onCancel: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
}>): ReactElement => (
  <Dialog
    open={open}
    onOpenChange={(next) => {
      if (!next) onClose();
    }}
  >
    <DialogContent className='ring-border' showCloseButton={!locked}>
      <DialogTitle>크리에이터 신청 {action}</DialogTitle>
      <DialogDescription>
        {name}님의 신청을 {action}하시겠어요?
      </DialogDescription>
      <form className='space-y-4' onSubmit={(event) => void onSubmit(event)}>
        <div className='space-y-2'>
          <Label htmlFor='decision-reason'>처리 이유 (선택)</Label>
          <Textarea
            id='decision-reason'
            value={reason}
            maxLength={decisionReasonLimit}
            rows={3}
            disabled={locked}
            className='min-h-24 resize-none px-3 py-2 text-sm'
            onChange={(event) => onReasonChange(event.target.value)}
          />
        </div>
        {error && (
          <p role='alert' className='text-sm text-destructive'>
            {error}
          </p>
        )}
        <div className='flex justify-end gap-2'>
          <Button
            type='button'
            variant='outline'
            className='border-border'
            disabled={locked}
            onClick={onCancel}
          >
            취소
          </Button>
          <Button type='submit' disabled={locked}>
            {locked ? '처리 중...' : `${action} 확정`}
          </Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
);
