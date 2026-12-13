'use client';

import type { ReactElement } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { resolveApiImage } from '@/lib/api-client';

type ProfileAvatarProps = Readonly<{
  src: string | null;
  size: number;
  transparentFallback?: boolean;
}>;

export const ProfileAvatar = ({
  src,
  size,
  transparentFallback = false,
}: ProfileAvatarProps): ReactElement => (
  <Avatar
    aria-hidden='true'
    className='shrink-0'
    style={{ width: size, height: size }}
  >
    {src && (
      <AvatarImage
        src={resolveApiImage(src) ?? undefined}
        alt=''
        className='object-cover'
      />
    )}
    <AvatarFallback
      className={
        transparentFallback
          ? 'bg-transparent text-current'
          : 'bg-current/15 text-current'
      }
    >
      <svg
        aria-hidden='true'
        viewBox='0 0 24 24'
        fill='currentColor'
        className='size-full'
      >
        <circle cx='12' cy='8' r='3' />
        <path d='M6 19v-1a6 6 0 0 1 12 0v1z' />
      </svg>
    </AvatarFallback>
  </Avatar>
);
