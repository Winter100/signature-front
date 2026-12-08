import type { Metadata } from "next";
import type { ReactElement } from "react";
import { MyPagePanel } from "@/app/mypage/_features/components/mypage-panel";
import { AuthRoute } from "@/app/_features/components/auth-route";
import { ReceivedSignRequests } from "./_features/components/received-sign-requests";

export const metadata: Metadata = { title: "받은 요청" };

const Page = (): ReactElement => (
  <AuthRoute access="creator">
    <MyPagePanel title="받은 요청"><ReceivedSignRequests /></MyPagePanel>
  </AuthRoute>
);

export default Page;
