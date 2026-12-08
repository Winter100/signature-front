import type { Metadata } from "next";
import type { ReactElement } from "react";
import { CreatorSearch } from "@/app/request/_features/components/creator-search";

export const metadata: Metadata = { title: "사인 요청하기" };

const RequestPage = (): ReactElement => (
  <>
    <h1 className="mb-7 text-3xl font-display font-normal tracking-tight sm:text-5xl">사인 요청하기</h1>
    <CreatorSearch />
  </>
);

export default RequestPage;
