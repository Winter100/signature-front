import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { AuthRoute } from '@/app/_features/components/auth-route';
import { MyPagePanel } from '@/app/mypage/_features/components/mypage-panel';
import { CreatorSettings } from './_features/components/creator-settings';

export const metadata: Metadata = { title: '크리에이터 설정' };

export const instant = false;

const CreatorPage = (): ReactElement => (
  <AuthRoute access='creator'>
    <MyPagePanel title='크리에이터 설정'>
      <CreatorSettings />
    </MyPagePanel>
  </AuthRoute>
);

export default CreatorPage;
