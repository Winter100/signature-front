"use client";

import { Skeleton } from "@/components/ui/skeleton";

import { useQuery } from "@tanstack/react-query";
import { Inbox } from "lucide-react";
import Link from "next/link";
import { useState, type ReactElement } from "react";
import { MemberNickname } from "@/app/_features/components/member-nickname";
import { ProfileAvatar } from "@/app/_features/components/profile-avatar";
import { useMemberRequest } from "@/app/_features/hooks/member-request";
import { useAuthSession } from "@/app/_features/providers/auth-provider";
import { Button } from "@/components/ui/button";
import {
  adminApplicationsKey, applicationDate, applicationStatuses, creatorApplicationsApi, creatorApplicationsPath,
  type ApplicationStatus, type ApplicationSummary,
} from "./creator-applications";

export const CreatorApplicationList = (): ReactElement => {
  const [status, setStatus] = useState<ApplicationStatus>("PENDING");
  const { session } = useAuthSession();
  const memberRequest = useMemberRequest();
  const applications = useQuery({
    queryKey: [...adminApplicationsKey(session?.simpleMember.id), "list", status],
    enabled: session?.simpleMember.role === "ADMIN",
    refetchOnMount: "always",
    refetchOnWindowFocus: "always",
    retry: false,
    queryFn: async ({ signal }): Promise<readonly ApplicationSummary[]> => {
      const { data } = await memberRequest<readonly ApplicationSummary[]>({
        method: "GET", url: `${creatorApplicationsApi}?status=${status}`, signal,
      });
      return data;
    },
  });

  return (
    <div className="space-y-4" aria-busy={applications.isFetching}>
      <div role="group" aria-label="신청 상태" className="flex border-b border-border">
        {applicationStatuses.map(({ value, label }) => (
          <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)}
            className={`-mb-px min-h-11 flex-1 cursor-pointer border-b-2 px-4 text-sm font-bold transition-colors hover:text-primary focus-visible:rounded-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:flex-none sm:px-7 ${status === value
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground"}`}>
            {label}
          </button>
        ))}
      </div>
      {applications.isPending ? (
        <div role="status" aria-label="신청 목록을 불러오는 중입니다."
          className="divide-y divide-border rounded-xl border border-border">
          {[1, 2, 3].map((item: number) => (
            <div key={item} className="flex items-center gap-3 px-4 py-3">
              <Skeleton className="size-9 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3 w-32 max-w-full" />
                <Skeleton className="h-3 w-24 max-w-full" />
              </div>
              <Skeleton className="h-3 w-16 shrink-0" />
            </div>
          ))}
        </div>
      ) : applications.isError ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-destructive">신청 목록을 불러오지 못했습니다.</p>
          <Button type="button" size="sm" variant="outline" className="border-border" disabled={applications.isFetching}
            onClick={() => void applications.refetch()}>다시 시도</Button>
        </div>
      ) : applications.data.length === 0 ? (
        <div role="status" className="grid min-h-52 place-content-center justify-items-center gap-4 rounded-xl bg-background/60 px-4 py-8 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
            <Inbox aria-hidden="true" className="size-6" />
          </span>
          <p className="text-sm font-bold">내역이 없습니다</p>
        </div>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
          {applications.data.map((application: ApplicationSummary) => (
            <li key={application.id}>
              <Link href={`${creatorApplicationsPath}/${application.id}`}
                className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm hover:bg-muted focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring">
                <div className="flex min-w-0 items-center gap-3">
                  <ProfileAvatar src={application.profileImage ?? null} size={36} />
                  <dl className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-2 gap-y-0.5">
                    <dt className="text-xs text-muted-foreground">현재 닉네임</dt>
                    <dd className="wrap-anywhere font-semibold"><MemberNickname nickname={application.currentNickname ?? "정보 없음"} role={application.currentRole} /></dd>
                    <dt className="text-xs text-muted-foreground">신청 닉네임</dt>
                    <dd className="wrap-anywhere">{application.name}</dd>
                  </dl>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {application.status === "PENDING" && application.firstViewedAt === null && (
                    <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">미확인</span>
                  )}
                  <time className="text-xs text-muted-foreground" dateTime={application.createdAt}>
                    {applicationDate.format(new Date(application.createdAt))}
                  </time>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
