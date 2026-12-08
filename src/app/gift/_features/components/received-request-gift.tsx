"use client";

import Link from "next/link";
import type { ReactElement } from "react";
import { AuthRoute } from "@/app/_features/components/auth-route";
import type { RequestStatus } from "@/app/mypage/received-requests/_features/data/received-requests";
import { useReceivedRequests } from "@/app/mypage/received-requests/_features/data/use-received-requests";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { GiftForm } from "./gift-form";

type ReceivedRequestGiftProps = Readonly<{ requestId: string; status: RequestStatus }>;

export const GiftRequestSkeleton = (): ReactElement => (
  <div role="status" className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
    <span className="sr-only">받은 요청을 불러오는 중입니다.</span>
    <div aria-hidden="true" className="h-44 rounded-2xl bg-muted motion-safe:animate-pulse" />
    <div aria-hidden="true" className="h-72 rounded-2xl bg-muted motion-safe:animate-pulse" />
  </div>
);

export const GiftRequestNotice = ({
  retry,
}: Readonly<{ retry?: () => void }>): ReactElement => (
  <Card className="grid justify-items-start gap-3">
    <p role={retry ? "alert" : "status"} className="text-sm">
      {retry ? "받은 요청을 불러오지 못했습니다." : "받은 요청을 찾을 수 없습니다."}
    </p>
    <div className="flex flex-wrap gap-2">
      {retry && <Button type="button" variant="outline" onClick={retry}>다시 시도</Button>}
      <Button asChild variant="outline">
        <Link href="/mypage/received-requests">받은 요청 목록</Link>
      </Button>
    </div>
  </Card>
);

const GiftRequest = ({ requestId, status }: ReceivedRequestGiftProps): ReactElement => {
  const query = useReceivedRequests(status);
  if (query.isPending) return <GiftRequestSkeleton />;
  if (query.isLoadingError) return <GiftRequestNotice retry={() => void query.refetch()} />;

  const request = query.data?.find(({ id }) => String(id) === requestId);
  return request ? <GiftForm key={request.id} request={request} /> : <GiftRequestNotice />;
};

export const ReceivedRequestGift = (props: ReceivedRequestGiftProps): ReactElement => (
  <AuthRoute access="creator" pending={<GiftRequestSkeleton />}>
    <GiftRequest {...props} />
  </AuthRoute>
);
