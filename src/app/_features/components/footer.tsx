'use client';

import Link from 'next/link';
import { useSyncExternalStore, type ReactElement } from 'react';

const currentYear = (): number => new Date().getFullYear();
const serverYear = (): null => null;

const subscribeToYear = (onChange: () => void): (() => void) => {
  const timer: number = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(timer);
};

export const Footer = ({
  wordmark,
}: Readonly<{
  wordmark: ReactElement;
}>): ReactElement => {
  const year: number | null = useSyncExternalStore(
    subscribeToYear,
    currentYear,
    serverYear,
  );

  return (
    <footer className='mt-auto border-t border-border bg-chrome'>
      <div className='mx-auto w-[calc(100%-2rem)] max-w-290 py-2'>
        <div className='flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between'>
          <div className='space-y-8'>
            {wordmark}
            <p className='text-sm text-muted-foreground mt-1'>
              직접 그린 사인을 선물하고, 좋아하는 크리에이터에게 사인을
              요청하세요.
            </p>
          </div>
          <nav aria-label='푸터 메뉴' className='shrink-0'>
            <ul className='flex flex-wrap gap-x-5 gap-y-3 text-sm font-medium text-muted-foreground'>
              <li>
                <Link href='/#guide-title' className='hover:text-primary'>
                  이용 안내
                </Link>
              </li>
              <li>
                <Link href='/request' className='hover:text-primary'>
                  사인 요청
                </Link>
              </li>
              <li>
                <Link href='/mypage' className='hover:text-primary'>
                  마이페이지
                </Link>
              </li>
            </ul>
          </nav>
        </div>
        <p className='mt-2 text-xs text-muted-foreground'>
          © {year && `${year} `}Signletter. All rights reserved.
        </p>
      </div>
    </footer>
  );
};
