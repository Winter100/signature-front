import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { AuthRoute } from '@/app/_features/components/auth-route';
import { MyPagePanel } from '@/app/mypage/_features/components/mypage-panel';
import { CreatorApplication } from './creator-application';

export const metadata: Metadata = { title: '크리에이터 신청' };

export const instant = false;

const CreatorApplicationPage = (): ReactElement => (
  <AuthRoute access='user'>
    <MyPagePanel title='크리에이터 신청'>
      <CreatorApplication />
    </MyPagePanel>
  </AuthRoute>
);

export default CreatorApplicationPage;
