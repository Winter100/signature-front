import { memberQueryKey } from "@/app/_features/providers/auth-provider";
import type { CreatorPlatform } from "@/app/request/_features/creator-directory";

export const adminUsersPath = "/mypage/admin/users";
export const adminUsersApi = "/api/v1/admin/users";
export const adminCreatorsApi = "/api/v1/admin/creators";
export const adminUsersKey = (administratorId: number | undefined) =>
  [...memberQueryKey, "admin-users", administratorId] as const;

export type ManagedUserRole = "CREATOR" | "USER";

export type UserListLocation = Readonly<{ role: ManagedUserRole; nickname: string; page: number }>;

export const readUserListLocation = (params: Pick<URLSearchParams, "get">): UserListLocation => {
  const page: number = Number(params.get("page"));
  return {
    role: params.get("role") === "CREATOR" ? "CREATOR" : "USER",
    nickname: (params.get("nickname") ?? "").trim().slice(0, 255),
    page: Number.isInteger(page) && page >= 0 && page <= 2_147_483_647 ? page : 0,
  };
};

export const userManagementHref = (location: UserListLocation, id?: number): string => {
  const params = new URLSearchParams({ role: location.role });
  if (location.nickname) params.set("nickname", location.nickname);
  if (location.page > 0) params.set("page", String(location.page));
  return `${adminUsersPath}${id === undefined ? "" : `/${id}`}?${params}`;
};

export type ManagedUserProfile = Readonly<{
  id: number;
  nickname: string;
  profileImage: string | null;
  role: ManagedUserRole;
  acceptingRequests: boolean;
  platforms?: readonly CreatorPlatform[];
  createdAt: string | null;
}>;

export type ManagedUserDirectory = Readonly<{
  items: readonly ManagedUserProfile[];
  totalCount: number;
  totalPages: number;
}>;

export type ManagedUserDetail = Readonly<{
  profile: ManagedUserProfile;
  creatorStatistics: Readonly<{
    received: number;
    completed: number;
    rejected: number;
    pending: number;
    gifted: number;
  }> | null;
  userStatistics: Readonly<{
    receivedGifts: number;
    storedGifts: number;
    sentRequests: number;
    completed: number;
    rejected: number;
    pending: number;
  }> | null;
}>;

export type CreatorApproval = Readonly<{
  name: string;
  homepage: string;
  email: string | null;
  introduction: string | null;
  submittedAt: string;
  decisionReason: string | null;
  approvedAt: string | null;
}>;

export type CreatorRoleChange = Readonly<{
  id: number;
  administratorId: number;
  administratorNickname: string;
  previousRole: ManagedUserRole;
  nextRole: ManagedUserRole;
  reason: string;
  changedAt: string;
}>;

export const creatorRoleLabel: Record<ManagedUserRole, string> = {
  CREATOR: "크리에이터",
  USER: "일반 유저",
};

export const adminCreatorDate = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Seoul",
});
