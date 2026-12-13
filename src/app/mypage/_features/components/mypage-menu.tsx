'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { usePathname } from 'next/navigation';
import { useEffect, type ReactElement } from 'react';
import { useMemberRequest } from '@/app/_features/hooks/member-request';
import { useAuthSession } from '@/app/_features/providers/auth-provider';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  adminApplicationsKey,
  creatorApplicationsApi,
  creatorApplicationsPath,
} from '@/app/mypage/admin/_features/creator-applications';
import { adminUsersPath } from '@/app/mypage/admin/_features/admin-users';

const menuGroups = [
  {
    id: 'account',
    title: '내 계정',
    items: [
      { href: '/mypage', label: '활동 요약' },
      { href: '/mypage/profile', label: '내 정보' },
    ],
  },
  {
    id: 'fan',
    title: '팬 활동',
    items: [
      { href: '/mypage/signatures', label: '보관 중인 사인' },
      { href: '/mypage/sent-requests', label: '보낸 사인 요청' },
    ],
  },
  {
    id: 'creator',
    title: '크리에이터 활동',
    items: [
      { href: '/mypage/received-requests', label: '받은 요청' },
      { href: '/mypage/sent-gifts', label: '선물한 사인' },
      { href: '/mypage/creator', label: '크리에이터 설정' },
    ],
  },
  {
    id: 'applicant',
    title: '크리에이터 활동',
    items: [{ href: '/mypage/creator-application', label: '크리에이터 신청' }],
  },
  {
    id: 'admin-members',
    title: '회원 관리',
    items: [
      { href: adminUsersPath, label: '유저 관리' },
      { href: creatorApplicationsPath, label: '크리에이터 신청 관리' },
    ],
  },
  {
    id: 'admin-settings',
    title: '서비스 설정',
    items: [{ href: '/mypage/admin/platforms', label: '플랫폼 관리' }],
  },
] as const;

const MenuLink = ({
  href,
  label,
  active,
  unreadCount = 0,
}: Readonly<{
  href: string;
  label: string;
  active: boolean;
  unreadCount?: number;
}>): ReactElement => (
  <Link
    href={href}
    aria-current={active ? 'page' : undefined}
    className={`relative flex min-h-10 items-center rounded-lg px-3 py-2 text-sm font-bold break-keep ${
      active ? 'bg-accent text-accent-foreground' : 'text-muted-foreground'
    }`}
  >
    <span>{label}</span>
    {unreadCount > 0 && (
      <>
        <span
          aria-hidden='true'
          className='absolute top-1 right-1 grid min-h-4 min-w-4 place-items-center rounded-full bg-primary px-0.5 text-[10px] leading-none text-primary-foreground tabular-nums'
        >
          {unreadCount}
        </span>
        <span className='sr-only'>미확인 신청 {unreadCount}건</span>
      </>
    )}
  </Link>
);

export const MyPageMenu = (): ReactElement => {
  const pathname: string = usePathname();
  const { session, signOut } = useAuthSession();
  const role = session?.simpleMember.role;
  const request = useMemberRequest();
  const { data: unreadCount, refetch: refreshUnread } = useQuery({
    queryKey: [
      ...adminApplicationsKey(session?.simpleMember.id),
      'unread-count',
    ],
    enabled: role === 'ADMIN',
    retry: false,
    refetchOnWindowFocus: 'always',
    queryFn: async ({ signal }): Promise<number> => {
      const { data } = await request<Readonly<{ count: number }>>({
        method: 'GET',
        url: `${creatorApplicationsApi}/unread-count`,
        signal,
      });
      return data.count;
    },
  });
  useEffect(() => {
    if (role === 'ADMIN' && pathname === creatorApplicationsPath) {
      void refreshUnread({ cancelRefetch: false });
    }
  }, [pathname, refreshUnread, role]);
  const visibleGroups = menuGroups.filter(
    ({ id }) =>
      (id !== 'creator' || role === 'CREATOR') &&
      (id !== 'applicant' || role === 'USER') &&
      (!id.startsWith('admin-') || role === 'ADMIN'),
  );

  return (
    <nav
      aria-label='마이페이지 메뉴'
      className='grid gap-3 rounded-2xl border border-border bg-card p-3'
    >
      {visibleGroups.map(({ id, title, items }) => (
        <section
          key={id}
          aria-labelledby={`mypage-menu-${id}`}
          className='min-w-0 border-b border-border px-1 pb-3'
        >
          <h2
            id={`mypage-menu-${id}`}
            className='mb-1.5 px-3 text-xs font-bold text-muted-foreground'
          >
            {title}
          </h2>
          <ul className='grid gap-0.5'>
            {items.map(({ href, label }) => (
              <li key={href}>
                <MenuLink
                  href={href}
                  label={label}
                  active={
                    pathname === href ||
                    (href !== '/mypage' && pathname.startsWith(`${href}/`))
                  }
                  unreadCount={
                    href === creatorApplicationsPath ? unreadCount : undefined
                  }
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
      <Dialog>
        <DialogTrigger asChild>
          <Button
            type='button'
            variant='ghost'
            className='min-h-10 justify-start rounded-lg px-3 py-2 font-sans text-sm font-bold text-muted-foreground sm:px-3'
          >
            로그아웃
          </Button>
        </DialogTrigger>
        <DialogContent showCloseButton={false}>
          <DialogTitle>로그아웃하시겠어요?</DialogTitle>
          <DialogDescription>
            마이페이지를 이용하려면 다시 로그인해야 합니다.
          </DialogDescription>
          <div className='flex justify-end gap-2'>
            <DialogClose asChild>
              <Button type='button' variant='outline'>
                취소
              </Button>
            </DialogClose>
            <Button type='button' onClick={signOut}>
              로그아웃
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </nav>
  );
};
