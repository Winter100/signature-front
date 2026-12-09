import type { Metadata } from "next";
import { Suspense, type ReactElement } from "react";
import { MyPagePanel } from "../_features/components/mypage-panel";
import { SignaturePractice } from "./_features/components/signature-practice";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "사인 연습" };

const Page = (): ReactElement => (
  <MyPagePanel title="사인 연습">
    <Suspense fallback={
      <div role="status" aria-label="사인 연습을 불러오는 중입니다." className="space-y-4">
        <Skeleton className="h-10 w-48 max-w-full rounded-md" />
        <Skeleton className="h-9 w-60 max-w-full rounded-md" />
        <Skeleton className="mx-auto aspect-[40/17] w-full max-w-3xl rounded-xl" />
      </div>
    }>
      <SignaturePractice />
    </Suspense>
  </MyPagePanel>
);

export default Page;
