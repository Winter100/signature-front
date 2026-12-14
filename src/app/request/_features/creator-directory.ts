import { queryOptions, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useAuthSession } from "@/app/_features/providers/auth-provider";
import { apiClient } from "@/lib/api-client";

export type DirectoryCreator = Readonly<{
  platforms: readonly string[];
  platformDetails?: readonly CreatorPlatform[];
  id: number;
  nickname: string;
  profileImage: string | null;
  role: "CREATOR";
}>;

export const creatorDirectoryKey = ["creator-directory"] as const;
const directoryUrl = "/api/v1/member/allow/creators";
const directoryPageSize = 36;

type CreatorDirectoryPage = Readonly<{
  items: readonly DirectoryCreator[];
  totalCount: number;
  page: number;
  size: number;
  totalPages: number;
}>;

export type CreatorPlatform = Readonly<{ id: number; value: string; imageUrl?: string | null }>;
export const CREATOR_PLATFORMS_URL = "/api/v1/member/creator/platforms";

export const creatorPlatformsQuery = queryOptions({
  queryKey: ["creator-platforms"],
  refetchOnMount: "always",
  queryFn: async ({ signal }): Promise<readonly CreatorPlatform[]> => {
    const { data } = await apiClient.get<readonly CreatorPlatform[]>(CREATOR_PLATFORMS_URL, {
      signal,
      timeout: 10_000,
    });
    return data;
  },
});

export const useCreatorDirectory = (page: number, platformId: number | null, nickname: string): UseQueryResult<CreatorDirectoryPage> => {
  const { session } = useAuthSession();

  return useQuery({
    queryKey: [...creatorDirectoryKey, "page", session?.simpleMember.id ?? null, platformId, nickname, page],
    enabled: session !== undefined,
    refetchOnMount: "always",
    queryFn: async ({ signal }): Promise<CreatorDirectoryPage> => {
      const params = new URLSearchParams({ page: String(page), size: String(directoryPageSize) });
      if (platformId !== null) params.set("platformId", String(platformId));
      if (nickname) params.set("nickname", nickname);
      const url = `${directoryUrl}/page?${params}`;
      // The public directory includes the viewer's card in the regular pagination.
      const { data } = await apiClient.get<CreatorDirectoryPage>(url, { signal, timeout: 10_000 });
      return data;
    },
  });
};

export const useRequestableCreator = (creatorId: string, enabled: boolean): UseQueryResult<DirectoryCreator | null> => useQuery({
  queryKey: [...creatorDirectoryKey, "detail", creatorId],
  enabled,
  refetchOnMount: "always",
  queryFn: async ({ signal }): Promise<DirectoryCreator | null> => {
    try {
      const { data } = await apiClient.get<DirectoryCreator>(`${directoryUrl}/${creatorId}`, { signal, timeout: 10_000 });
      return data;
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.status === 404) return null;
      throw error;
    }
  },
});
