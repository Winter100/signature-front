import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { MyPagePanel } from '@/app/mypage/_features/components/mypage-panel';
import { MemberProfile } from '@/app/mypage/profile/_features/components/member-profile';

export const metadata: Metadata = { title: '내 정보' };
export const instant = false;

const Page = (): ReactElement => (
  <MyPagePanel title='내 정보'>
    <MemberProfile />
  </MyPagePanel>
);

export default Page;
