import type { MemberRole } from "@/app/_features/components/member-nickname";

export const requestStatuses = ["PENDING", "RESOLVE", "REJECT"] as const;
export type RequestStatus = (typeof requestStatuses)[number];
type RequestMember = Readonly<{ id: number; nickname: string; profileImage: string | null; role?: MemberRole | null }>;

export type ReceivedRequest = Readonly<{
  id: number;
  fan: RequestMember;
  creator: RequestMember;
  nickname: string | null;
  signInscription: string | null;
  messageToCreator: string | null;
  status: RequestStatus;
  createdAt: string;
}>;
