"use client";

import { Skeleton } from "@/components/ui/skeleton";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactElement } from "react";
import { MemberNickname } from "@/app/_features/components/member-nickname";
import { ProfileAvatar } from "@/app/_features/components/profile-avatar";
import { useMemberRequest } from "@/app/_features/hooks/member-request";
import { memberQueryKey, useAuthSession } from "@/app/_features/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  applicationDate, applicationStatusLabel, creatorApplicationsApi, creatorApplicationsPath, decisionReasonLimit,
  type ApplicationDecision, type ApplicationDetail,
} from "./creator-applications";

const safeHomepage = (homepage: string): string | undefined => {
  try {
    const url = new URL(homepage);
    if (url.protocol === "http:" || url.protocol === "https:") return url.href;
  } catch {
    return undefined;
  }
};

export const CreatorApplicationDetail = (): ReactElement => {
  const { applicationId } = useParams<{ applicationId: string }>();
  const validId: boolean = /^[1-9][0-9]{0,18}$/.test(applicationId);
  const { session } = useAuthSession();
  const memberRequest = useMemberRequest();
  const queryClient = useQueryClient();
  const [decision, setDecision] = useState<ApplicationDecision | null>(null);
  const [reason, setReason] = useState<string>("");
  const [feedback, setFeedback] = useState<string>("");
  const [decisionError, setDecisionError] = useState<string>("");
  const submitting = useRef<boolean>(false);
  const queryRoot = [...memberQueryKey, "admin-creator-applications", session?.simpleMember.id] as const;
  const detailKey = [...queryRoot, "detail", applicationId] as const;
  const endpoint = `${creatorApplicationsApi}/${applicationId}`;
  const detail = useQuery({
    queryKey: detailKey,
    enabled: session?.simpleMember.role === "ADMIN" && validId,
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
    retry: false,
    queryFn: async ({ signal }): Promise<ApplicationDetail> => {
      const { data } = await memberRequest<ApplicationDetail>({ method: "GET", url: endpoint, signal });
      return data;
    },
  });

  const save = useMutation({
    retry: false,
    mutationFn: async (status: ApplicationDecision): Promise<ApplicationDetail> => {
      const { data } = await memberRequest<ApplicationDetail>({
        method: "PUT", url: `${endpoint}/decision`, data: { status, reason: reason.trim() },
      });
      return data;
    },
  });

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!decision || submitting.current) return;
    submitting.current = true;
    setDecisionError("");
    try {
      const updated: ApplicationDetail = await save.mutateAsync(decision);
      queryClient.setQueryData(detailKey, updated);
      void queryClient.invalidateQueries({ queryKey: [...queryRoot, "list"] });
      setDecision(null);
      setFeedback(updated.status === "ACCEPTED" ? "신청을 승인했습니다." : "신청을 거절했습니다.");
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.status === 409) {
        const current = await detail.refetch();
        void queryClient.invalidateQueries({ queryKey: [...queryRoot, "list"] });
        if (!current.isError && current.data && current.data.status !== "PENDING") {
          setDecision(null);
          setFeedback("이미 처리된 신청입니다. 최신 상태를 표시했습니다.");
        } else {
          setDecisionError("신청을 처리할 수 없습니다. 신청자의 상태를 확인해 주세요.");
        }
      } else {
        setDecisionError("신청을 처리하지 못했습니다. 다시 시도해 주세요.");
      }
    } finally {
      submitting.current = false;
    }
  };

  const back = (
    <Button asChild variant="ghost" size="sm">
      <Link href={creatorApplicationsPath}><ArrowLeft aria-hidden="true" /> 신청 목록</Link>
    </Button>
  );

  if (!validId || detail.isError || !detail.data) {
    const notFound: boolean = !validId || (isAxiosError(detail.error) && detail.error.response?.status === 404);
    return (
      <div className="space-y-3">
        {back}
        {!validId || detail.isError ? (
          <p role="alert" className="text-sm text-destructive">
            {notFound ? "신청서를 찾을 수 없습니다." : "신청서를 불러오지 못했습니다."}
          </p>
        ) : (
          <div role="status" aria-label="신청서를 불러오는 중입니다." className="space-y-4 rounded-xl border border-border p-4">
            <div className="flex items-center gap-3">
              <Skeleton className="size-10 rounded-full" />
              <Skeleton className="h-4 w-32" />
            </div>
            <Skeleton className="h-4 w-48 max-w-full" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </div>
        )}
        {detail.isError && !notFound && (
          <Button type="button" size="sm" variant="outline" className="border-border" disabled={detail.isFetching}
            onClick={() => void detail.refetch()}>다시 시도</Button>
        )}
      </div>
    );
  }

  const application: ApplicationDetail = detail.data;
  const homepage: string | undefined = safeHomepage(application.homepage);
  const locked: boolean = save.isPending || detail.isFetching;
  const action = decision === "ACCEPTED" ? "승인" : "거절";

  return (
    <div className="space-y-4">
      {back}
      <dl className="grid gap-4 rounded-xl border border-border p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">현재 닉네임</dt>
          <dd className="mt-1 flex min-w-0 items-center gap-2 font-semibold">
            <ProfileAvatar src={application.profileImage ?? null} size={36} />
            <MemberNickname nickname={application.currentNickname ?? "정보 없음"} role={application.currentRole} />
          </dd>
        </div>
        <div><dt className="text-muted-foreground">신청 닉네임</dt><dd className="mt-1 wrap-anywhere font-semibold">{application.name}</dd></div>
        <div><dt className="text-muted-foreground">상태</dt><dd className="mt-1">{applicationStatusLabel[application.status]}</dd></div>
        <div className="min-w-0">
          <dt className="text-muted-foreground">대표 주소</dt>
          <dd className="mt-1 wrap-anywhere">
            {homepage ? <a className="text-primary underline" href={homepage} target="_blank" rel="noreferrer">{application.homepage}</a> : application.homepage}
          </dd>
        </div>
        <div><dt className="text-muted-foreground">연락 이메일</dt><dd className="mt-1 wrap-anywhere">{application.email || "미입력"}</dd></div>
        <div>
          <dt className="text-muted-foreground">신청일</dt>
          <dd className="mt-1"><time dateTime={application.createdAt}>{applicationDate.format(new Date(application.createdAt))}</time></dd>
        </div>
        {application.status !== "PENDING" && (
          <div className="sm:col-span-2">
            <dt className="text-muted-foreground">처리 이유</dt>
            <dd className="mt-1 whitespace-pre-wrap wrap-anywhere">{application.decisionReason ?? "미입력"}</dd>
          </div>
        )}
      </dl>
      <p role="status" className="empty:hidden text-sm font-medium text-primary">{feedback}</p>
      {application.status === "PENDING" && (
        <div className="flex flex-wrap gap-2">
          {(["ACCEPTED", "REJECTED"] as const).map((status) => (
            <Button key={status} type="button" disabled={locked} variant={status === "ACCEPTED" ? "default" : "outline"}
              className={status === "REJECTED" ? "border-border" : undefined}
              onClick={() => { setReason(""); setFeedback(""); setDecisionError(""); setDecision(status); }}>
              {applicationStatusLabel[status]}
            </Button>
          ))}
        </div>
      )}
      <Dialog open={decision !== null} onOpenChange={(open) => { if (!open && !submitting.current) setDecision(null); }}>
        <DialogContent className="ring-border" showCloseButton={!locked}>
          <DialogTitle>크리에이터 신청 {action}</DialogTitle>
          <DialogDescription>{application.name}님의 신청을 {action}하시겠어요?</DialogDescription>
          <form className="space-y-4" onSubmit={(event) => void submit(event)}>
            <div className="space-y-2">
              <Label htmlFor="decision-reason">처리 이유 (선택)</Label>
              <Textarea id="decision-reason" value={reason} maxLength={decisionReasonLimit} rows={3} disabled={locked}
                onChange={(event) => setReason(event.target.value)} />
            </div>
            {decisionError && <p role="alert" className="text-sm text-destructive">{decisionError}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" className="border-border" disabled={locked} onClick={() => setDecision(null)}>취소</Button>
              <Button type="submit" disabled={locked}>{locked ? "처리 중..." : `${action} 확정`}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
