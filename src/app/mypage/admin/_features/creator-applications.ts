import type { MemberRole } from "@/app/_features/components/member-nickname";

export const creatorApplicationsPath = "/mypage/admin/creator-applications";
export const creatorApplicationsApi = "/api/v1/admin/creator-applications";
export const decisionReasonLimit = 500;

export const applicationStatuses = [
  { value: "PENDING", label: "대기" },
  { value: "REJECTED", label: "거절" },
  { value: "ACCEPTED", label: "승인" },
] as const;

export type ApplicationStatus = (typeof applicationStatuses)[number]["value"];
export type ApplicationDecision = Exclude<ApplicationStatus, "PENDING">;

export type ApplicationSummary = Readonly<{
  id: number;
  name: string;
  currentNickname: string | null;
  currentRole?: MemberRole | null;
  profileImage: string | null;
  status: ApplicationStatus;
  createdAt: string;
}>;

export type ApplicationDetail = ApplicationSummary & Readonly<{
  homepage: string;
  email: string | null;
  decisionReason: string | null;
}>;

export const applicationStatusLabel: Record<ApplicationStatus, string> = {
  PENDING: "대기",
  REJECTED: "거절",
  ACCEPTED: "승인",
};

export const applicationDate = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeZone: "Asia/Seoul",
});
