import type { Metadata } from "next";
import type { ReactElement } from "react";
import { MyPagePanel } from "@/app/mypage/_features/components/mypage-panel";
import { AdminPlatforms } from "../_features/admin-platforms";

export const metadata: Metadata = { title: "플랫폼 관리" };

const Page = (): ReactElement => (
  <MyPagePanel title="플랫폼 관리"><AdminPlatforms /></MyPagePanel>
);

export default Page;
