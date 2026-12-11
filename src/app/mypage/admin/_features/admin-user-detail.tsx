"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { ArrowLeft, ClipboardList, History, ShieldMinus } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useRef, useState, type ReactElement, type ReactNode, type SubmitEvent } from "react";
import { MemberNickname } from "@/app/_features/components/member-nickname";
import { ProfileAvatar } from "@/app/_features/components/profile-avatar";
import { useMemberRequest } from "@/app/_features/hooks/member-request";
import { activitySummaryQueryKey, memberQueryKey, useAuthSession } from "@/app/_features/providers/auth-provider";
import { creatorDirectoryKey } from "@/app/request/_features/creator-directory";
import { CreatorPlatformBadges } from "@/app/request/_features/components/creator-identity";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  adminCreatorDate, adminCreatorsApi, adminUsersKey, adminUsersApi, creatorRoleLabel,
  readUserListLocation, userManagementHref, type CreatorApproval, type ManagedUserDetail,
  type ManagedUserRole, type CreatorRoleChange, type UserListLocation,
} from "./admin-users";
import { adminApplicationsKey, safeApplicationHomepage } from "./creator-applications";

const creatorFields = [
  { key: "received", label: "총 받은 요청" },
  { key: "completed", label: "처리 완료" },
  { key: "rejected", label: "거절 및 종료" },
  { key: "pending", label: "대기 중" },
  { key: "gifted", label: "총 선물한 사인" },
] as const;

const userFields = [
  { key: "receivedGifts", label: "받은 사인 누적" },
  { key: "storedGifts", label: "현재 보관 중인 사인" },
  { key: "sentRequests", label: "보낸 요청 누적" },
  { key: "pending", label: "대기 중" },
  { key: "completed", label: "완료" },
  { key: "rejected", label: "거절 및 종료" },
] as const;

const joinedDate = new Intl.DateTimeFormat("ko-KR", { dateStyle: "long", timeZone: "Asia/Seoul" });

const date = (value: string): ReactElement => (
  <time dateTime={value}>{adminCreatorDate.format(new Date(value))}</time>
);

const Field = ({ label, children }: Readonly<{ label: string; children: ReactNode }>): ReactElement => (
  <div className="space-y-1">
    <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
    <dd className="whitespace-pre-wrap wrap-anywhere text-sm">{children}</dd>
  </div>
);

const homepageLink = (homepage: string): ReactNode => {
  const href: string | undefined = safeApplicationHomepage(homepage);
  return href ? <a href={href} target="_blank" rel="noreferrer" className="text-primary underline">{homepage}</a> : homepage;
};

const ApprovalFields = ({ application }: Readonly<{ application: CreatorApproval }>): ReactElement => (
  <dl className="grid gap-4 sm:grid-cols-2">
    <Field label="신청 당시 이름">{application.name}</Field>
    <Field label="신청일">{date(application.submittedAt)}</Field>
    <Field label="채널">{homepageLink(application.homepage)}</Field>
    <Field label="연락 이메일">{application.email || "기재 없음"}</Field>
    <Field label="소개">{application.introduction || "기재 없음"}</Field>
    <Field label="승인 일시">{application.approvedAt ? date(application.approvedAt) : "기록 없음"}</Field>
    <Field label="승인 메시지">{application.decisionReason || "기재 없음"}</Field>
  </dl>
);

export const AdminUserDetail = (): ReactElement => {
  const { userId } = useParams<{ userId: string }>();
  const params = useSearchParams();
  const { session } = useAuthSession();
  const request = useMemberRequest();
  const client = useQueryClient();
  const [approvalOpen, setApprovalOpen] = useState<boolean>(false);
  const [historyOpen, setHistoryOpen] = useState<boolean>(false);
  const [confirmOpen, setConfirmOpen] = useState<boolean>(false);
  const [nextRole, setNextRole] = useState<ManagedUserRole>("CREATOR");
  const [reason, setReason] = useState<string>("");
  const submitting = useRef<boolean>(false);
  const root = adminUsersKey(session?.simpleMember.id);
  const key = [...root, "detail", userId] as const;
  const api: string = `${adminCreatorsApi}/${encodeURIComponent(userId)}`;
  const enabled: boolean = session?.simpleMember.role === "ADMIN" && /^[1-9][0-9]{0,18}$/.test(userId);

  const detail = useQuery({
    queryKey: key, enabled, retry: false,
    queryFn: async ({ signal }): Promise<ManagedUserDetail> =>
      (await request<ManagedUserDetail>({ url: `${adminUsersApi}/${encodeURIComponent(userId)}`, method: "GET", signal })).data,
  });
  const profile = detail.data?.profile;
  const creatorStatistics = detail.data?.creatorStatistics;
  const userStatistics = detail.data?.userStatistics;
  const creator: boolean = profile?.role === "CREATOR";
  const listLocation: UserListLocation = readUserListLocation(params);
  const backHref: string = userManagementHref({
    ...listLocation,
    role: params.has("role") ? listLocation.role : profile?.role ?? listLocation.role,
  });
  const statistics = creatorStatistics
    ? creatorFields.map(({ key: field, label }) => ({ label, count: creatorStatistics[field] }))
    : userStatistics
      ? userFields.map(({ key: field, label }) => ({ label, count: userStatistics[field] }))
      : [];
  const approval = useQuery({
    queryKey: [...key, "approval"], enabled: enabled && creator && approvalOpen, retry: false,
    queryFn: async ({ signal }): Promise<CreatorApproval | null> => {
      const { data } = await request<CreatorApproval | "">({ url: `${api}/approval`, method: "GET", signal });
      return data || null;
    },
  });
  const history = useQuery({
    queryKey: [...key, "role-changes"], enabled: enabled && creator && historyOpen, retry: false,
    queryFn: async ({ signal }): Promise<readonly CreatorRoleChange[]> =>
      (await request<readonly CreatorRoleChange[]>({ url: `${api}/role-changes`, method: "GET", signal })).data,
  });

  const changeRole = useMutation({
    retry: false,
    mutationFn: async (message: string): Promise<void> => {
      await request<void>({ url: `${api}/role`, method: "PUT", data: { role: "USER", reason: message } });
    },
    onSuccess: async (): Promise<void> => {
      setConfirmOpen(false);
      setReason("");
      submitting.current = false;
      const memberId: number = Number(userId);
      await Promise.all([
        root,
        adminApplicationsKey(session?.simpleMember.id),
        creatorDirectoryKey,
        activitySummaryQueryKey,
        [...memberQueryKey, "received-sign-requests", memberId],
        [...memberQueryKey, "sent-sign-requests"],
        [...memberQueryKey, "sent-gifts", memberId],
        [...memberQueryKey, "creator-application", memberId],
      ].map((queryKey) => client.invalidateQueries({ queryKey })));
    },
    onError: (error: unknown): void => {
      submitting.current = false;
      if (isAxiosError(error) && error.response?.status === 409) {
        void client.invalidateQueries({ queryKey: root });
      }
    },
  });

  const busy: boolean = detail.isFetching || detail.isPaused || changeRole.isPending
    || (approvalOpen && (approval.isFetching || approval.isPaused))
    || (historyOpen && (history.isFetching || history.isPaused));

  const submitChange = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const message: string = reason.trim();
    if (busy || submitting.current || nextRole !== "USER" || !message) return;
    submitting.current = true;
    changeRole.mutate(message);
  };

  const updateConfirmation = (open: boolean): void => {
    if (busy || submitting.current) return;
    changeRole.reset();
    setReason("");
    setConfirmOpen(open);
  };

  return (
    <div className="space-y-5" aria-busy={busy}>
      <Button asChild variant="ghost" size="sm">
        <Link href={backHref} aria-disabled={busy} onClick={(event) => { if (busy) event.preventDefault(); }}
          className="aria-disabled:pointer-events-none aria-disabled:opacity-50">
          <ArrowLeft aria-hidden="true" /> 목록으로
        </Link>
      </Button>
      {!enabled && <p role="alert">유저를 찾을 수 없습니다.</p>}
      {enabled && detail.isPending && <p role="status">유저 정보를 불러오는 중입니다.</p>}
      {detail.isError && (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-destructive">유저 정보를 불러오지 못했습니다.</p>
          <Button variant="outline" disabled={busy} onClick={() => void detail.refetch()}>다시 시도</Button>
        </div>
      )}
      {profile && (
        <>
          <section className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-card p-5" aria-label="프로필">
            <ProfileAvatar src={profile.profileImage} size={52} />
            <div className="min-w-0 flex-1 space-y-1">
              <h2 className="text-lg font-semibold">
                <MemberNickname nickname={profile.nickname} role={profile.role} />
              </h2>
              <CreatorPlatformBadges platforms={profile.platforms ?? []} />
              <p className="text-xs text-muted-foreground">
                가입일 {profile.createdAt
                  ? <time dateTime={profile.createdAt}>{joinedDate.format(new Date(profile.createdAt))}</time>
                  : "기록 없음"}
              </p>
              {creator && <p className="text-xs text-muted-foreground">
                {profile.acceptingRequests ? "사인 요청 받는 중" : "사인 요청 꺼짐"}
              </p>}
            </div>
            <span className="rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <span className="sr-only">회원 권한 </span>{creatorRoleLabel[profile.role]}
            </span>
          </section>

          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5" aria-label="사인 활동 통계">
            {statistics.map(({ label, count }) => (
              <div key={label} className="rounded-xl border border-border bg-card p-3">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="mt-1 text-lg font-semibold text-primary tabular-nums">
                  {count.toLocaleString("ko-KR")}
                </dd>
              </div>
            ))}
          </dl>

          {creator && !changeRole.isSuccess && (
            <div className="grid gap-2 rounded-xl border border-border bg-background/50 p-3 sm:flex sm:flex-wrap sm:items-center">
              <Dialog open={approvalOpen} onOpenChange={(open) => { if (!busy) setApprovalOpen(open); }}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="justify-start" disabled={busy}>
                    <ClipboardList aria-hidden="true" className="text-primary" /> 신청·승인 내역 보기
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-h-[85dvh] overflow-y-auto" showCloseButton={!busy}>
                  <DialogTitle>신청·승인 내역</DialogTitle>
                  <DialogDescription>가장 최근 승인된 신청입니다.</DialogDescription>
                  {approval.isPending && <p role="status">신청·승인 내역을 불러오는 중입니다.</p>}
                  {approval.isError && (
                    <div className="space-y-2">
                      <p role="alert">신청·승인 내역을 불러오지 못했습니다.</p>
                      <Button variant="outline" disabled={busy} onClick={() => void approval.refetch()}>다시 시도</Button>
                    </div>
                  )}
                  {approval.data === null && <p role="status">승인된 신청 기록이 없습니다.</p>}
                  {approval.data && <ApprovalFields application={approval.data} />}
                  <DialogClose asChild><Button variant="outline" className="justify-self-end" disabled={busy}>닫기</Button></DialogClose>
                </DialogContent>
              </Dialog>
              <Dialog open={historyOpen} onOpenChange={(open) => { if (!busy) setHistoryOpen(open); }}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="justify-start" disabled={busy}>
                    <History aria-hidden="true" className="text-primary" /> 권한 변경 기록 보기
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-h-[85dvh] overflow-y-auto" showCloseButton={!busy}>
                  <DialogTitle>권한 변경 기록</DialogTitle>
                  <DialogDescription>관리자가 처리한 권한 변경을 최신순으로 표시합니다.</DialogDescription>
                  {history.isPending && <p role="status">변경 기록을 불러오는 중입니다.</p>}
                  {history.isError && (
                    <div className="space-y-2">
                      <p role="alert">변경 기록을 불러오지 못했습니다.</p>
                      <Button variant="outline" disabled={busy} onClick={() => void history.refetch()}>다시 시도</Button>
                    </div>
                  )}
                  {history.data?.length === 0 && <p role="status">권한 변경 기록이 없습니다.</p>}
                  {history.data && (
                    <ul className="space-y-3">
                      {history.data.map((change) => (
                        <li key={change.id} className="space-y-2 rounded-lg border border-border p-3 text-sm">
                          <p className="font-semibold">{creatorRoleLabel[change.previousRole]} → {creatorRoleLabel[change.nextRole]}</p>
                          <p className="text-muted-foreground">{change.administratorNickname} (#{change.administratorId}) · {date(change.changedAt)}</p>
                          <p className="whitespace-pre-wrap wrap-anywhere">{change.reason}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                  <DialogClose asChild><Button variant="outline" className="justify-self-end" disabled={busy}>닫기</Button></DialogClose>
                </DialogContent>
              </Dialog>
                <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                <select aria-label="변경할 회원 권한" value={nextRole} disabled={busy}
                  onChange={(event) => setNextRole(event.target.value === "USER" ? "USER" : "CREATOR")}
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50">
                  <option value="CREATOR">크리에이터</option>
                  <option value="USER">유저</option>
                </select>
                <Dialog open={confirmOpen} onOpenChange={updateConfirmation}>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="justify-start border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      disabled={busy || nextRole === profile.role}>
                      <ShieldMinus aria-hidden="true" /> 권한 변경
                    </Button>
                  </DialogTrigger>
                  <DialogContent showCloseButton={!busy}>
                    <DialogTitle>일반 유저로 변경하시겠어요?</DialogTitle>
                    <DialogDescription>대기 중인 사인 요청이 종료되고 새 요청을 받을 수 없게 됩니다. 이미 선물한 사인은 보존됩니다.</DialogDescription>
                    <form onSubmit={submitChange} className="space-y-3">
                      <label className="block text-sm font-medium" htmlFor="creator-role-reason">변경 사유 (필수)</label>
                      <Textarea id="creator-role-reason" required maxLength={500} rows={4} value={reason}
                        className="resize-none" disabled={busy} onChange={(event) => setReason(event.target.value)} />
                      {changeRole.isError && <p role="alert" className="text-sm text-destructive">권한을 변경하지 못했습니다. 현재 권한을 확인한 뒤 다시 시도해 주세요.</p>}
                      <div className="flex justify-end gap-2">
                        <DialogClose asChild><Button type="button" variant="outline" disabled={busy}>취소</Button></DialogClose>
                        <Button type="submit" variant="destructive" disabled={!reason.trim() || busy}>
                          {changeRole.isPending ? "변경 중…" : "일반 유저로 변경"}
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          )}

          {changeRole.isSuccess && <p role="status" className="text-sm text-primary">일반 유저로 변경했습니다.</p>}
        </>
      )}
    </div>
  );
};
