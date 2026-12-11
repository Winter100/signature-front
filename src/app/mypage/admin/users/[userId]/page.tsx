import type { Metadata } from "next";
import { Suspense, type ReactElement } from "react";
import { MyPagePanel } from "@/app/mypage/_features/components/mypage-panel";
import { AdminUserDetail } from "../../_features/admin-user-detail";

export const metadata: Metadata = { title: "유저 상세" };

const Page = (): ReactElement => (
  <MyPagePanel title="유저 상세">
    <Suspense fallback={<p role="status">유저 정보를 불러오는 중입니다.</p>}>
      <AdminUserDetail />
    </Suspense>
  </MyPagePanel>
);

export default Page;
