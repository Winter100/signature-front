import Link from 'next/link';
import type { Metadata } from 'next';
import type { ReactElement, ReactNode } from 'react';
import { QueryProvider } from '@/app/_features/providers/query-provider';
import { AuthProvider } from '@/app/_features/providers/auth-provider';
import { HeaderAuth } from '@/app/_features/components/header-auth';
import '@fontsource/jua/400.css';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: '사인레터 | 당신의 사인, 누군가의 소장품.',
    template: '%s | 사인레터',
  },
  description:
    '직접 그린 사인을 팬에게 선물하고, 좋아하는 사람에게 사인을 요청하세요.',
};

const Wordmark = (): ReactElement => (
  <Link href='/' className='text-2xl font-black tracking-[-0.08em]'>
    Signletter<span className='text-primary'>.</span>
  </Link>
);

const RootLayout = ({
  children,
}: Readonly<{ children: ReactNode }>): ReactElement => (
  <html lang='ko' className='dark'>
    <body className='flex min-h-screen flex-col bg-background font-sans text-foreground'>
      <QueryProvider>
        <AuthProvider>
          <header className='border-b border-border bg-chrome'>
            <div className='mx-auto flex min-h-16 w-[calc(100%-2rem)] max-w-290 items-center justify-between gap-3 md:min-h-19'>
              <Wordmark />
              <nav
                aria-label='서비스 안내'
                className='flex items-center gap-3 text-xs font-bold sm:gap-6'
              >
                <Link href='/request' className='hover:text-primary'>
                  사인 요청
                </Link>
                <HeaderAuth />
              </nav>
            </div>
          </header>
          {children}
        </AuthProvider>
      </QueryProvider>
      <footer className='border-t border-border'>
        <div className='mx-auto w-[calc(100%-2rem)] max-w-290 py-6'>
          <Wordmark />
        </div>
      </footer>
    </body>
  </html>
);

export default RootLayout;
