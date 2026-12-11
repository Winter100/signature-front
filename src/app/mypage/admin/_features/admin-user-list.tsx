"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Search, UsersRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactElement, type SubmitEvent } from "react";
import { MemberNickname } from "@/app/_features/components/member-nickname";
import { ProfileAvatar } from "@/app/_features/components/profile-avatar";
import { useMemberRequest } from "@/app/_features/hooks/member-request";
import { useAuthSession } from "@/app/_features/providers/auth-provider";
import { CreatorPlatformBadges } from "@/app/request/_features/components/creator-identity";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  adminUsersKey, adminUsersApi, creatorRoleLabel, readUserListLocation, userManagementHref,
  type ManagedUserDirectory, type ManagedUserRole, type UserListLocation,
} from "./admin-users";

const roles: readonly ManagedUserRole[] = ["USER", "CREATOR"];

export const AdminUserList = (): ReactElement => {
  const location: UserListLocation = readUserListLocation(useSearchParams());
  return (
    <div className="space-y-4">
      <nav aria-label="유저 유형" className="flex gap-1 rounded-xl border border-border bg-background/50 p-1">
        {roles.map((role) => (
          <Link key={role} href={userManagementHref(role === location.role ? location : { role, nickname: "", page: 0 })}
            aria-current={role === location.role ? "page" : undefined}
            className="flex min-h-9 flex-1 items-center justify-center rounded-lg px-3 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:bg-primary/15 aria-[current=page]:text-primary">
            {creatorRoleLabel[role]}
          </Link>
        ))}
      </nav>
      <UserList key={JSON.stringify([location.role, location.nickname])} location={location} />
    </div>
  );
};

const UserList = ({ location }: Readonly<{ location: UserListLocation }>): ReactElement => {
  const { session } = useAuthSession();
  const request = useMemberRequest();
  const router = useRouter();
  const { role, nickname, page } = location;
  const [search, setSearch] = useState<string>(nickname);
  const creators = useQuery({
    queryKey: [...adminUsersKey(session?.simpleMember.id), "list", role, nickname, page],
    enabled: session?.simpleMember.role === "ADMIN",
    retry: false,
    queryFn: async ({ signal }): Promise<ManagedUserDirectory> => {
      const query = new URLSearchParams({ role, nickname, page: String(page) });
      return (await request<ManagedUserDirectory>({ url: `${adminUsersApi}?${query}`, method: "GET", signal })).data;
    },
  });
  const busy: boolean = creators.isFetching || creators.isPaused;

  const searchCreators = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (busy) return;
    router.push(userManagementHref({ role, nickname: search.trim(), page: 0 }), { scroll: false });
  };

  return (
    <div className="space-y-4" aria-busy={busy}>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background/50 p-2">
        <form className="flex min-w-0 flex-1 items-center gap-1.5 sm:max-w-64" onSubmit={searchCreators} role="search">
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="유저 닉네임" placeholder="닉네임 검색" maxLength={255} disabled={busy}
              className="h-8 rounded-md py-0 pr-2 pl-7 text-xs"
              value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
          <Button type="submit" variant="secondary" size="sm" className="h-8 px-2.5 text-xs" disabled={busy}>검색</Button>
        </form>
        {creators.data && (
          <p className="shrink-0 px-1 text-sm text-muted-foreground">
            총 <strong className="font-semibold text-foreground tabular-nums">{creators.data.totalCount.toLocaleString("ko-KR")}</strong>명
          </p>
        )}
      </div>

      {creators.isPending && <p role="status">유저 목록을 불러오는 중입니다.</p>}
      {creators.isError && (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-destructive">유저 목록을 불러오지 못했습니다.</p>
          <Button variant="outline" disabled={busy} onClick={() => void creators.refetch()}>다시 시도</Button>
        </div>
      )}
      {creators.data && (
        <>
          {creators.data.items.length === 0 && (
            <div role="status" className="grid place-items-center gap-2 rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
              <UsersRound aria-hidden="true" className="size-5" />
              조회된 유저가 없습니다.
            </div>
          )}
          <ul className="grid gap-2">
            {creators.data.items.map((creator) => (
              <li key={creator.id}>
                <Link href={userManagementHref(location, creator.id)}
                  className="group grid min-h-20 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-xl border border-border bg-background/50 p-3 transition-colors hover:border-primary/40 hover:bg-accent sm:grid-cols-[auto_minmax(0,1fr)_auto_auto] sm:gap-x-4 sm:px-4">
                  <div className="row-span-2 sm:row-span-1">
                    <ProfileAvatar src={creator.profileImage} size={44} />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="font-semibold"><MemberNickname nickname={creator.nickname} role={creator.role} /></p>
                    <CreatorPlatformBadges platforms={creator.platforms ?? []} />
                  </div>
                  {creator.role === "CREATOR" && (
                    <span className={`col-start-2 row-start-2 w-fit rounded-full px-2.5 py-1 text-xs font-medium sm:col-start-3 sm:row-start-1 ${
                      creator.acceptingRequests ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
                    }`}>
                      {creator.acceptingRequests ? "사인 요청 받는 중" : "사인 요청 꺼짐"}
                    </span>
                  )}
                  <ChevronRight aria-hidden="true" className="col-start-3 row-span-2 row-start-1 size-4 text-muted-foreground transition-colors group-hover:text-primary sm:col-start-4 sm:row-span-1" />
                </Link>
              </li>
            ))}
          </ul>
          {(page > 0 || creators.data.totalPages > 1) && (
            <nav aria-label="유저 목록 페이지" className="flex items-center justify-center gap-3">
              <Button variant="outline" size="sm" disabled={busy || page === 0}
                onClick={() => router.push(userManagementHref({ ...location, page: page - 1 }), { scroll: false })}>이전</Button>
              <span className="text-sm">{page + 1} / {Math.max(1, creators.data.totalPages)}</span>
              <Button variant="outline" size="sm" disabled={busy || page + 1 >= creators.data.totalPages}
                onClick={() => router.push(userManagementHref({ ...location, page: page + 1 }), { scroll: false })}>다음</Button>
            </nav>
          )}
        </>
      )}
    </div>
  );
};
