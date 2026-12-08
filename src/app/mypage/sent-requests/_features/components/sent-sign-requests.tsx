"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useQuery } from "@tanstack/react-query";
import { Send } from "lucide-react";
import Link from "next/link";
import type { ReactElement } from "react";
import { memberQueryKey, useAuthSession } from "@/app/_features/providers/auth-provider";

import { MemberNickname, type MemberRole } from "@/app/_features/components/member-nickname";
import { ProfileAvatar } from "@/app/_features/components/profile-avatar";
import { useMemberRequest } from "@/app/_features/hooks/member-request";

type RequestMember = Readonly<{ id: number; nickname: string; profileImage: string | null; role?: MemberRole | null }>;
type SentRequest = Readonly<{
  id: number;
  fan: RequestMember;
  creator: RequestMember;
  nickname: string | null;
  signInscription: string | null;
  messageToCreator: string | null;
  createdAt: string;
}>;

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeZone: "Asia/Seoul",
});

const PendingBadge = (): ReactElement => (
  <Badge className="h-auto rounded-full bg-primary/15 px-2.5 py-1 text-xs font-bold text-primary">대기</Badge>
);

const RequestDetails = ({ request }: Readonly<{ request: SentRequest }>): ReactElement => {
  const { creator, createdAt, nickname, signInscription, messageToCreator } = request;
  const details = [
    { label: "사인에 들어갈 이름", value: nickname },
    { label: "받고 싶은 문구", value: signInscription },
    { label: "크리에이터에게 보낸 메시지", value: messageToCreator },
  ].filter(({ value }) => value?.trim());

  return (
    <>
      <header className="flex items-center gap-3">
        <ProfileAvatar key={creator.profileImage ?? ""} src={creator.profileImage} size={36} />
        <div className="min-w-0">
          <DialogTitle className="wrap-anywhere font-bold leading-normal"><MemberNickname nickname={creator.nickname} role={creator.role} />에게 보낸 요청</DialogTitle>
          <time className="block text-xs text-muted-foreground" dateTime={createdAt}>{dateFormat.format(new Date(createdAt))}</time>
        </div>
        <PendingBadge />
      </header>
      {details.length ? (
        <dl className="mt-4 grid gap-3 border-t border-border pt-4">
          {details.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-xs font-bold text-muted-foreground">{label}</dt>
              <dd className="mt-1 text-sm wrap-anywhere whitespace-pre-wrap">{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-4 border-t border-border pt-4 text-sm text-muted-foreground">추가로 입력한 내용이 없습니다.</p>
      )}
    </>
  );
};

const RequestRow = ({ request }: Readonly<{ request: SentRequest }>): ReactElement => {
  const { creator } = request;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-3 rounded-xl border-border bg-background p-3 text-left font-sans whitespace-normal sm:px-4"
        >
          <ProfileAvatar key={creator.profileImage ?? ""} src={creator.profileImage} size={36} />
          <MemberNickname nickname={creator.nickname} role={creator.role} className="font-bold" />
          <PendingBadge />
          <span aria-hidden="true" className="text-muted-foreground">›</span>
        </Button>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        onPointerDownOutside={(event) => event.preventDefault()}
        className="block max-h-[85dvh] overflow-y-auto rounded-2xl border border-border p-5 text-base ring-0 sm:max-w-lg"
      >
        <RequestDetails request={request} />
        <div className="mt-5 flex justify-end">
          <DialogClose asChild><Button variant="outline">닫기</Button></DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export const SentSignRequests = (): ReactElement => {
  const { session } = useAuthSession();
  const memberRequest = useMemberRequest();
  const query = useQuery({
    queryKey: [...memberQueryKey, "sent-sign-requests", session?.simpleMember.id],
    enabled: Boolean(session),
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    queryFn: async ({ signal }): Promise<readonly SentRequest[]> => {
      const { data } = await memberRequest<readonly SentRequest[]>({
        method: "GET",
        url: "/api/v1/sign/request/fan",
        signal,
      });
      if (!Array.isArray(data)) throw new Error("Invalid sign request list response");
      return data;
    },
  });

  if (query.isPending) {
    return (
      <div role="status">
        <span className="sr-only">사인 요청을 불러오는 중입니다.</span>
        <div aria-hidden="true" className="divide-y divide-border rounded-xl border border-border motion-safe:animate-pulse">
          {[1, 2, 3].map((row) => (
            <div key={row} className="flex h-16 items-center gap-3 px-4">
              <div className="size-9 shrink-0 rounded-full bg-muted" />
              <div className="h-4 w-28 max-w-full rounded bg-muted" />
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (!query.data) {
    return (
      <div className="grid justify-items-start gap-3">
        <p role="alert" className="text-sm text-destructive">사인 요청을 불러오지 못했습니다.</p>
        <Button type="button" variant="outline" onClick={() => void query.refetch()} disabled={query.isFetching}>
          다시 시도
        </Button>
      </div>
    );
  }

  if (query.data.length === 0) {
    return (
      <div className="grid justify-items-center gap-4 rounded-xl border border-dashed border-border bg-background px-4 py-10 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-primary/15 text-primary">
          <Send aria-hidden="true" className="size-5" />
        </span>
        <p className="text-sm font-bold">대기 중인 사인 요청이 없습니다.</p>
        <Button asChild variant="outline"><Link href="/request">크리에이터 둘러보기</Link></Button>
      </div>
    );
  }

  const groups = new Map<string, SentRequest[]>();
  for (const request of query.data) {
    const date: string = dateFormat.format(new Date(request.createdAt));
    const group: SentRequest[] | undefined = groups.get(date);
    if (group) group.push(request);
    else groups.set(date, [request]);
  }

  return (
    <div
      role="region"
      aria-label="보낸 사인 요청 목록"
      tabIndex={0}
      className="grid max-h-[min(55dvh,36rem)] gap-5 overflow-y-auto overscroll-contain p-1 focus-visible:-outline-offset-2"
    >
      {Array.from(groups, ([date, group]) => (
        <section key={date}>
          <h3 className="mb-2 text-sm font-bold text-muted-foreground">{date}</h3>
          <ul className="grid gap-2">
            {group.map((request) => <li key={request.id}><RequestRow request={request} /></li>)}
          </ul>
        </section>
      ))}
    </div>
  );
};
