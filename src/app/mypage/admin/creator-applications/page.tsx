import type { Metadata } from "next";
import type { ReactElement } from "react";
import { MyPagePanel } from "@/app/mypage/_features/components/mypage-panel";
import { CreatorApplicationList } from "../_features/creator-application-list";

export const metadata: Metadata = { title: "크리에이터 신청 관리" };

const Page = (): ReactElement => (
  <MyPagePanel title="크리에이터 신청 관리"><CreatorApplicationList /></MyPagePanel>
);

export default Page;
