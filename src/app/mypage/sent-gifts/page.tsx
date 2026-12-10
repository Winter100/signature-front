import type { Metadata } from "next";
import type { ReactElement } from "react";
import { AuthRoute } from "@/app/_features/components/auth-route";
import { MyPagePanel } from "@/app/mypage/_features/components/mypage-panel";
import { SentGifts } from "./sent-gifts";

export const metadata: Metadata = { title: "선물한 사인" };

const Page = (): ReactElement => (
  <AuthRoute access="creator">
    <MyPagePanel title="선물한 사인"><SentGifts /></MyPagePanel>
  </AuthRoute>
);

export default Page;
