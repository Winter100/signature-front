import type { Metadata } from "next";
import { Suspense, type ReactElement } from "react";
import { GiftForm } from "@/app/gift/_features/components/gift-form";
import { requestStatuses } from "@/app/mypage/received-requests/_features/data/received-requests";
import { GiftRequestNotice, GiftRequestSkeleton, ReceivedRequestGift } from "./_features/components/received-request-gift";

export const metadata: Metadata = { title: "사인 선물하기" };

type GiftPageProps = Readonly<{
  searchParams: Promise<{ requestId?: string | string[]; status?: string | string[] }>;
}>;

const GiftContent = async ({ searchParams }: GiftPageProps): Promise<ReactElement> => {
  const { requestId, status } = await searchParams;
  const fromRequest = requestId !== undefined || status !== undefined;
  const requestStatus = requestStatuses.find((option) => option === status);
  const validRequestId = typeof requestId === "string" && /^[1-9][0-9]*$/.test(requestId);

  return (
    <>
      {!fromRequest && <GiftForm />}
      {fromRequest && (validRequestId && requestStatus
        ? <ReceivedRequestGift requestId={requestId} status={requestStatus} />
        : <GiftRequestNotice />)}
    </>
  );
};

const GiftPage = ({ searchParams }: GiftPageProps): ReactElement => (
  <main className="mx-auto w-[calc(100%-2rem)] max-w-5xl flex-1 py-8 sm:py-12">
    <header className="mb-6 border-b border-border pb-5 sm:mb-8">
      <h1 className="font-display text-3xl tracking-tight sm:text-4xl">사인 선물하기</h1>
    </header>
    <Suspense fallback={<GiftRequestSkeleton />}>
      <GiftContent searchParams={searchParams} />
    </Suspense>
  </main>
);

export default GiftPage;
