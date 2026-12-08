import type { Metadata } from "next";
import { Suspense, type ReactElement } from "react";
import { MyPagePanel } from "../_features/components/mypage-panel";
import { SignaturePractice } from "./_features/components/signature-practice";

export const metadata: Metadata = { title: "사인 연습" };

const Page = (): ReactElement => (
  <MyPagePanel title="사인 연습"><Suspense fallback={<p role="status">사인 연습을 불러오는 중입니다.</p>}><SignaturePractice /></Suspense></MyPagePanel>
);

export default Page;
