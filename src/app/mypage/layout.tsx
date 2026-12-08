import type { ReactElement, ReactNode } from "react";
import { AuthRoute } from "@/app/_features/components/auth-route";
import { MyPageMenu } from "@/app/mypage/_features/components/mypage-menu";

const MyPageLayout = ({ children }: Readonly<{ children: ReactNode }>): ReactElement => (
  <AuthRoute access="member">
    <main className="mx-auto w-[calc(100%-2rem)] max-w-290 flex-1 py-10 sm:py-16">
      <header className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl">마이페이지</h1>
      </header>
      <div className="grid min-w-0 items-start gap-4 md:grid-cols-[13rem_minmax(0,1fr)]">
        <MyPageMenu />
        {children}
      </div>
    </main>
  </AuthRoute>
);

export default MyPageLayout;
