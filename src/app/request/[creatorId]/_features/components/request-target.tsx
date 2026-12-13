"use client";

import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import Link from "next/link";
import { useEffect, type ReactElement } from "react";
import { AuthRoute } from "@/app/_features/components/auth-route";
import { useMemberRequest } from "@/app/_features/hooks/member-request";
import { memberQueryKey, useAuthSession } from "@/app/_features/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { MemberRole } from "@/app/_features/components/member-nickname";
import { RequestDetails } from "./request-details";
import { RequestForm } from "./request-form";
import { useRequestableCreator } from "@/app/request/_features/creator-directory";

type RequestTargetProps = Readonly<{ creatorId: string }>;

type TodayRequestResponse = Readonly<{
  request: Readonly<{
    id: number;
    creator: Readonly<{ id: number; nickname: string; role?: MemberRole | null }>;
    nickname: string | null;
    signInscription: string | null;
    messageToCreator: string | null;
    createdAt: string;
  }> | null;
}>;

const requestDate = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Asia/Seoul",
});
const dayMs = 24 * 60 * 60 * 1_000;
const seoulOffsetMs = 9 * 60 * 60 * 1_000;

export const RequestSkeleton = (): ReactElement => (
  <div role="status" aria-label="사인 요청 화면을 불러오는 중" className="grid gap-4 lg:grid-cols-2">
    <div aria-hidden="true" className="h-80 rounded-xl bg-muted motion-safe:animate-pulse" />
    <div aria-hidden="true" className="h-64 rounded-xl bg-muted motion-safe:animate-pulse" />
  </div>
);

const CreatorRequest = ({ creatorId }: RequestTargetProps): ReactElement => {
  const { session } = useAuthSession();
  const memberRequest = useMemberRequest();
  const today = useQuery({
    queryKey: [...memberQueryKey, "today-sign-request", session?.simpleMember.id, creatorId],
    enabled: Boolean(session),
    refetchOnMount: "always",
    queryFn: async ({ signal }): Promise<TodayRequestResponse> => {
      const { data } = await memberRequest<TodayRequestResponse>({
        method: "GET",
        url: `/api/v1/sign/request/${creatorId}/today`,
        signal,
      });
      return data;
    },
  });
  const { refetch } = today;
  useEffect(() => {
    let timer: number;
    const scheduleMidnightRefresh = (): void => {
      const untilMidnight = dayMs - ((Date.now() + seoulOffsetMs) % dayMs);
      timer = window.setTimeout(() => {
        void refetch();
        scheduleMidnightRefresh();
      }, untilMidnight);
    };
    scheduleMidnightRefresh();
    return () => window.clearTimeout(timer);
  }, [refetch]);

  const target = useRequestableCreator(creatorId, today.isFetchedAfterMount && today.data?.request === null);

  if (today.isError || (today.data && today.data.request === undefined)) {
    return (
      <div className="grid justify-items-start gap-3">
        <p role="alert" className="text-sm text-destructive">오늘의 사인 요청을 확인하지 못했습니다.</p>
        <Button type="button" variant="outline" disabled={today.isFetching} onClick={() => void refetch()}>
          다시 시도
        </Button>
      </div>
    );
  }

  if (today.isPending || !today.isFetchedAfterMount) return <RequestSkeleton />;

  const saved = today.data.request;
  if (saved) {
    return (
      <Card asChild>
        <section aria-labelledby="request-completed">
          <div role="status" className="grid justify-items-center gap-3 rounded-xl border border-dashed border-border bg-background px-4 py-6 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-primary/15 text-primary">
              <Check aria-hidden="true" className="size-5" />
            </span>
            <h2 id="request-completed" className="break-keep text-sm font-bold">
              오늘 이 크리에이터에게 사인 요청을 완료했습니다.
            </h2>
            <time className="text-sm text-muted-foreground" dateTime={saved.createdAt}>
              {requestDate.format(new Date(saved.createdAt))}
            </time>
          </div>
          <RequestDetails creatorName={saved.creator.nickname} creatorRole={saved.creator.role} recipient={saved.nickname}
            inscription={saved.signInscription} message={saved.messageToCreator} />
        </section>
      </Card>
    );
  }

  if (target.isError) {
    return (
      <div className="grid justify-items-start gap-3">
        <p role="alert" className="text-sm text-destructive">크리에이터 정보를 불러오지 못했습니다.</p>
        <Button type="button" variant="outline" disabled={target.isFetching} onClick={() => void target.refetch()}>
          다시 시도
        </Button>
      </div>
    );
  }
  if (target.isPending || !target.isFetchedAfterMount) return <RequestSkeleton />;

  const creator = target.data;
  if (!creator) return <p role="status">이 크리에이터에게는 현재 사인을 요청할 수 없습니다.</p>;
  return <RequestForm key={creator.id} creator={creator} onSubmitted={async () => { await refetch(); }} />;
};

export const RequestTarget = ({ creatorId }: RequestTargetProps): ReactElement => {
  const { session } = useAuthSession();
  const ownRequest: boolean = Boolean(session && String(session.simpleMember.id) === creatorId);

  return (
    <AuthRoute access="member" loginDestination={`/login?next=${encodeURIComponent(`/request/${creatorId}`)}`}
      pending={<RequestSkeleton />}>
      {ownRequest ? (
        <Card className="grid justify-items-center gap-3 text-center">
          <p role="status" className="text-sm">자신에게는 사인을 요청할 수 없습니다.</p>
          <Button asChild variant="outline" size="sm"><Link href="/request">사인 요청 목록</Link></Button>
        </Card>
      ) : <CreatorRequest creatorId={creatorId} />}
    </AuthRoute>
  );
};
