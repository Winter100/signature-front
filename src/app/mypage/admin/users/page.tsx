import type { Metadata } from 'next';
import { Suspense, type ReactElement } from 'react';
import { MyPagePanel } from '@/app/mypage/_features/components/mypage-panel';
import { AdminUserList } from '../_features/admin-user-list';

export const metadata: Metadata = { title: '유저 관리' };

const Page = (): ReactElement => (
  <MyPagePanel title='유저 관리'>
    <Suspense fallback={<p role='status'>유저 정보를 불러오는 중입니다.</p>}>
      <AdminUserList />
    </Suspense>
  </MyPagePanel>
);

export default Page;
