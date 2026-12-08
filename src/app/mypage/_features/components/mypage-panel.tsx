import { Card } from '@/components/ui/card';
import type { ReactElement, ReactNode } from 'react';

type MyPagePanelProps = Readonly<{ title: string; children?: ReactNode }>;

export const MyPagePanel = ({
  title,
  children,
}: MyPagePanelProps): ReactElement => (
  <Card asChild>
    <section aria-labelledby='mypage-section-title'>
      <h2 id='mypage-section-title' className='font-display text-xl'>
        {title}
      </h2>
      <div className='mt-4'>
        {children ?? (
          <p className='grid min-h-36 place-items-center rounded-xl border border-dashed border-border bg-background p-4 text-center text-sm text-muted-foreground'>
            준비 중입니다.
          </p>
        )}
      </div>
    </section>
  </Card>
);
