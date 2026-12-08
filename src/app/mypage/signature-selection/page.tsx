import type { Metadata } from "next";
import type { ReactElement } from "react";
import { MyPagePanel } from "../_features/components/mypage-panel";
import { SignatureSelection } from "./signature-selection";

export const metadata: Metadata = { title: "사인 선택" };

const Page = (): ReactElement => (
  <MyPagePanel title="사인 선택"><SignatureSelection /></MyPagePanel>
);

export default Page;
