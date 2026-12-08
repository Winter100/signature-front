import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { Dashboard } from './_features/components/dashboard';
import { MyPagePanel } from '@/app/mypage/_features/components/mypage-panel';

export const metadata: Metadata = { title: '마이페이지' };

const MyPage = (): ReactElement => (
  <MyPagePanel title='활동 요약'>
    <Dashboard />
  </MyPagePanel>
);

export default MyPage;
