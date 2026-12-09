import type { ReactElement } from 'react';
import {
  MemberNickname,
  type MemberRole,
} from '@/app/_features/components/member-nickname';

type RequestDetailsProps = Readonly<{
  creatorName: string;
  creatorRole?: MemberRole | null;
  recipient: string | null;
  inscription: string | null;
  message: string | null;
  showEmptyFields?: boolean;
}>;

export const RequestDetails = ({
  creatorName,
  creatorRole,
  recipient,
  inscription,
  message,
  showEmptyFields = false,
}: RequestDetailsProps): ReactElement => (
  <dl className='mt-3 divide-y divide-border rounded-xl bg-muted/55 px-3 text-sm [&>div]:py-2.5 [&_dt]:text-xs [&_dt]:font-medium [&_dt]:text-muted-foreground'>
    <div>
      <dt>요청 대상</dt>
      <dd className='mt-1 wrap-anywhere font-bold text-primary'>
        From. <MemberNickname nickname={creatorName} role={creatorRole} />
      </dd>
    </div>
    {(showEmptyFields || recipient) && (
      <div>
        <dt>받는 분 이름</dt>
        <dd className='mt-1 min-h-5 wrap-anywhere'>{recipient}</dd>
      </div>
    )}
    {(showEmptyFields || inscription) && (
      <div>
        <dt>사인에 넣고 싶은 문구</dt>
        <dd className='mt-1 min-h-5 wrap-anywhere'>{inscription}</dd>
      </div>
    )}
    {(showEmptyFields || message) && (
      <div>
        <dt>크리에이터에게 전할 메시지</dt>
        <dd
          className={`mt-1 min-h-5 wrap-anywhere whitespace-pre-wrap text-xs leading-relaxed ${showEmptyFields ? 'h-16 overflow-y-auto overscroll-contain' : ''}`}
        >
          {message}
        </dd>
      </div>
    )}
  </dl>
);
