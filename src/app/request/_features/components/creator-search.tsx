"use client";

import { Skeleton } from "@/components/ui/skeleton";

import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Users } from "lucide-react";
import Link from "next/link";
import { useState, type ReactElement } from "react";
import { useAuthSession } from "@/app/_features/providers/auth-provider";

import { CreatorFilters } from "@/app/request/_features/components/creator-filters";
import { CreatorIdentity } from "@/app/request/_features/components/creator-identity";
import {
  useCreatorDirectory,
  creatorPlatformsQuery,
  type CreatorPlatform,
  type DirectoryCreator,
} from "@/app/request/_features/creator-directory";

const gridClass: string = "grid grid-cols-[repeat(auto-fill,minmax(min(100%,16.5rem),1fr))] gap-4 sm:gap-6";

export const CreatorSearch = (): ReactElement => {
  const { session } = useAuthSession();
  const [selectedPlatform, setSelectedPlatform] = useState<number | null>(null);
  const [page, setPage] = useState<number>(0);
  const platformQuery = useQuery(creatorPlatformsQuery);
  const platforms: readonly CreatorPlatform[] = platformQuery.data ?? [];
  const filter = platformQuery.isError ? undefined : platforms.find(({ id }) => id === selectedPlatform);
  const directory = useCreatorDirectory(page, filter?.id ?? null);
  const result = directory.data;
  const lastPage = Math.max(0, (result?.totalPages ?? 0) - 1);

  if (result && !directory.isFetching && !directory.isError && page > lastPage) {
    setPage(lastPage);
  }

  return (
    <>
      {platformQuery.isError ? (
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm text-destructive">플랫폼을 불러오지 못했습니다.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={platformQuery.isFetching}
            onClick={() => void platformQuery.refetch()}
          >
            플랫폼 다시 시도
          </Button>
        </div>
      ) : platformQuery.isPending ? (
        <div role="status" aria-label="플랫폼을 불러오는 중입니다." className="mb-6 flex flex-wrap gap-2">
          {[1, 2, 3, 4].map((item: number) => <Skeleton key={item} className="h-8 w-16 rounded-full" />)}
        </div>
      ) : (
        <CreatorFilters platforms={platforms} selected={filter?.id ?? null} onSelect={(platformId) => {
          setSelectedPlatform(platformId);
          setPage(0);
        }} />
      )}
      {directory.isPending ? (
        <div role="status" aria-label="크리에이터 목록을 불러오는 중입니다." className={gridClass}>
          {[1, 2, 3, 4].map((item: number) => (
            <Card key={item} className="flex items-center gap-3 p-4 sm:p-4">
              <Skeleton className="size-14 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-24 max-w-full" />
                <Skeleton className="h-3 w-16 max-w-full" />
              </div>
            </Card>
          ))}
        </div>
      ) : directory.isError ? (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm text-destructive">크리에이터 목록을 불러오지 못했습니다.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={directory.isFetching}
            onClick={() => void directory.refetch()}
          >
            크리에이터 목록 다시 시도
          </Button>
        </div>
      ) : result && result.items.length > 0 ? (
        <ul className={gridClass}>
          {result.items.map((creator: DirectoryCreator) => {
            const isOwnProfile: boolean = creator.id === session?.simpleMember.id;
            const identity = <CreatorIdentity creator={creator} size={56} />;

            return (
              <li key={creator.id}>
                {isOwnProfile ? (
                  <Card className="relative flex h-full items-center justify-between gap-2 overflow-hidden p-4 select-none sm:p-4">
                    {identity}
                    <span aria-hidden="true" className="absolute inset-0 bg-black/60" />
                    <span className="relative shrink-0 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-foreground">
                      나
                    </span>
                  </Card>
                ) : (
                  <Card asChild className="block h-full p-4 transition-colors hover:border-primary hover:bg-primary/5 sm:p-4">
                    <Link href={`/request/${creator.id}`}>{identity}</Link>
                  </Card>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mx-auto grid max-w-4xl justify-items-center gap-4 rounded-xl border border-dashed border-border bg-background px-4 py-10 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-primary/15 text-primary">
            <Users aria-hidden="true" className="size-5" />
          </span>
          <p role="status" className="text-sm font-bold">
            {filter
              ? "이 플랫폼에서 사인 요청을 받을 수 있는 크리에이터가 없습니다."
              : "현재 사인 요청을 받을 수 있는 크리에이터가 없습니다."}
          </p>
        </div>
      )}
      {result && !directory.isError && result.totalPages > 1 && (
        <nav aria-label="크리에이터 목록 페이지" className="mt-6 flex items-center justify-center gap-3">
          <Button type="button" variant="outline" size="sm" disabled={directory.isFetching || page === 0}
            onClick={() => setPage(page - 1)}>이전</Button>
          <span className="text-sm tabular-nums">{page + 1} / {result.totalPages}</span>
          <Button type="button" variant="outline" size="sm" disabled={directory.isFetching || page >= lastPage}
            onClick={() => setPage(page + 1)}>다음</Button>
        </nav>
      )}
    </>
  );
};
