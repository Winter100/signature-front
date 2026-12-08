import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useMemberRequest } from "@/app/_features/hooks/member-request";
import { memberQueryKey, useAuthSession } from "@/app/_features/providers/auth-provider";
import type { ReceivedRequest, RequestStatus } from "./received-requests";

export const useReceivedRequests = (status: RequestStatus): UseQueryResult<readonly ReceivedRequest[]> => {
  const { session } = useAuthSession();
  const memberRequest = useMemberRequest();

  return useQuery({
    queryKey: [...memberQueryKey, "received-sign-requests", session?.simpleMember.id, status],
    enabled: session?.simpleMember.role === "CREATOR",
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    queryFn: async ({ signal }): Promise<readonly ReceivedRequest[]> => {
      const { data } = await memberRequest<readonly ReceivedRequest[]>({
        method: "GET",
        url: `/api/v1/sign/request?status=${status}`,
        signal,
      });
      if (!Array.isArray(data)) throw new Error("Invalid received request list response");
      return data;
    },
  });
};
