import type { Metadata } from "next";
import type { ReactElement } from "react";
import { MyPagePanel } from "@/app/mypage/_features/components/mypage-panel";
import { CreatorApplicationDetail } from "../../_features/creator-application-detail";

export const metadata: Metadata = { title: "크리에이터 신청 상세" };

const Page = (): ReactElement => (
  <MyPagePanel title="크리에이터 신청 상세"><CreatorApplicationDetail /></MyPagePanel>
);

export default Page;
