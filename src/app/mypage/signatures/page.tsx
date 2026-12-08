import type { Metadata } from "next";
import type { ReactElement } from "react";
import { MyPagePanel } from "@/app/mypage/_features/components/mypage-panel";
import { ReceivedSignatures } from "./_features/components/received-signatures";

export const metadata: Metadata = { title: "보관 중인 사인" };

const Page = (): ReactElement => (
  <MyPagePanel title="보관 중인 사인"><ReceivedSignatures /></MyPagePanel>
);

export default Page;
