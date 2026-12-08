import type { Metadata } from "next";
import type { ReactElement } from "react";
import { MyPagePanel } from "@/app/mypage/_features/components/mypage-panel";
import { SentSignRequests } from "@/app/mypage/sent-requests/_features/components/sent-sign-requests";

export const metadata: Metadata = { title: "보낸 사인 요청" };

// The MyPage layout waits for the browser to restore the member session.
export const instant = false;

const Page = (): ReactElement => (
  <MyPagePanel title="보낸 사인 요청"><SentSignRequests /></MyPagePanel>
);

export default Page;
