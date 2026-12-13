import { cn } from 'cn';
import { Check } from 'lucide-react';
import type { ReactElement } from 'react';
import type { SimpleMember } from '@/app/_features/providers/auth-provider';

export type MemberRole = SimpleMember['role'];

export const creatorMark = {
  size: 14,
  gap: 4,
  background: '#7453AE',
  foreground: '#fff',
} as const;

type MemberNicknameProps = Readonly<{
  nickname: string;
  role?: MemberRole | null;
  truncate?: boolean;
  className?: string;
}>;

export const MemberNickname = ({
  nickname,
  role,
  truncate = false,
  className,
}: MemberNicknameProps): ReactElement => (
  <span
    className={cn(
      'inline-flex w-fit min-w-0 max-w-full items-center gap-1',
      className,
    )}
  >
    <span className={truncate ? 'min-w-0 truncate' : 'min-w-0 wrap-anywhere'}>
      {nickname}
    </span>
    {role === 'CREATOR' && (
      <span
        title='크리에이터'
        className='inline-flex shrink-0 self-center items-center justify-center rounded-full'
        style={{
          width: creatorMark.size,
          height: creatorMark.size,
          backgroundColor: creatorMark.background,
          color: creatorMark.foreground,
        }}
      >
        <Check aria-hidden='true' className='size-2.5' strokeWidth={3} />
        <span className='sr-only'>크리에이터</span>
      </span>
    )}
  </span>
);
