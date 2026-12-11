import type { MemberRole } from "@/app/_features/components/member-nickname";
import { memberQueryKey } from "@/app/_features/providers/auth-provider";

export const creatorApplicationsPath = "/mypage/admin/creator-applications";
export const creatorApplicationsApi = "/api/v1/admin/creator-applications";
export const adminApplicationsKey = (memberId: number | undefined) =>
  [...memberQueryKey, "admin-creator-applications", memberId] as const;
export const decisionReasonLimit = 500;

export const safeApplicationHomepage = (homepage: string): string | undefined => {
  try {
    const url: URL = new URL(homepage);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
};

export const applicationStatuses = [
  { value: "PENDING", label: "대기" },
  { value: "REJECTED", label: "거절" },
  { value: "ACCEPTED", label: "승인" },
] as const;

export type ApplicationStatus = (typeof applicationStatuses)[number]["value"] | "CANCELED";
export type ApplicationDecision = "ACCEPTED" | "REJECTED";

export type ApplicationSummary = Readonly<{
  id: number;
  name: string;
  currentNickname: string | null;
  currentRole?: MemberRole | null;
  profileImage: string | null;
  status: ApplicationStatus;
  createdAt: string;
  firstViewedAt: string | null;
}>;

export type ApplicationDetail = ApplicationSummary & Readonly<{
  memberId?: number | null;
  homepage: string;
  email: string | null;
  decisionReason: string | null;
  introduction?: string | null;
  canceledAt?: string | null;
}>;

export const applicationStatusLabel: Record<ApplicationStatus, string> = {
  PENDING: "대기",
  REJECTED: "거절",
  ACCEPTED: "승인",
  CANCELED: "신청 취소",
};

export const applicationDate = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeZone: "Asia/Seoul",
});
