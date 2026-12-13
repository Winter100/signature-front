'use client';

import Link from 'next/link';
import type { ReactElement } from 'react';
import { useAuthSession } from '@/app/_features/providers/auth-provider';

import { MemberNickname } from '@/app/_features/components/member-nickname';
import { ProfileAvatar } from '@/app/_features/components/profile-avatar';
import { Button } from '@/components/ui/button';

const headerButton: string = 'text-sm';

export const HeaderAuth = (): ReactElement => {
  const { session } = useAuthSession();

  if (session === undefined) {
    return (
      <Button asChild className={`${headerButton} invisible`}>
        <span aria-hidden='true'>로그인</span>
      </Button>
    );
  }
  if (!session)
    return (
      <Button asChild className={headerButton}><Link href='/login'>로그인</Link></Button>
    );

  const { id, nickname, profileImage, role } = session.simpleMember;
  return (
    <Button
      asChild
      variant='ghost'
      className={`${headerButton} h-9 min-h-9 min-w-0 gap-2 bg-secondary px-3 py-1 text-foreground hover:bg-accent sm:px-3 dark:hover:bg-accent`}
    >
      <Link href='/mypage' aria-label={`${nickname}${role === 'CREATOR' ? ', 크리에이터' : ''} 마이페이지`}>
        <ProfileAvatar key={`${id}:${profileImage ?? ''}`} src={profileImage} size={24} transparentFallback />
        <MemberNickname
          nickname={nickname}
          role={role}
          truncate
          className='max-w-24 items-center leading-5 sm:max-w-40 [&>:first-child]:relative [&>:first-child]:top-px'
        />
      </Link>
    </Button>
  );
};
