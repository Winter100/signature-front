import { queryOptions, useQuery, type UseQueryResult } from "@tanstack/react-query";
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

export const useCreatorDirectory = (enabled: boolean = true): UseQueryResult<readonly DirectoryCreator[]> => useQuery({
  queryKey: creatorDirectoryKey,
  enabled,
  refetchOnMount: "always",
  queryFn: async ({ signal }): Promise<readonly DirectoryCreator[]> => {
    const { data } = await apiClient.get<readonly DirectoryCreator[]>("/api/v1/member/allow/creators", {
      signal,
      timeout: 10_000,
    });
    return data;
  },
});
