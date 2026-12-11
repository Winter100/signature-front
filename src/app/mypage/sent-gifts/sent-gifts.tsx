"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Gift } from "lucide-react";
import { useCallback, useLayoutEffect, useState, type ReactElement } from "react";
import { SignatureGiftCard } from "@/app/_features/components/signature-gift-card";
import { useMemberRequest } from "@/app/_features/hooks/member-request";
import { memberQueryKey, useAuthSession, type SimpleMember } from "@/app/_features/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

type SentGift = Readonly<{
  id: number;
  fanNickname: string | null;
  recipientNickname: string;
  giftedAt: string;
  deleted: boolean;
}>;
type SentGiftPage = Readonly<{ items: readonly SentGift[]; totalCount: number; page: number; size: number; totalPages: number }>;
type SentGiftDetail = Readonly<{ message: string | null; hasImage: boolean; deleted: boolean }>;

const sentGiftsUrl = "/api/v1/sign/gifts/sent";
const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Seoul",
});
const countFormat = new Intl.NumberFormat("ko-KR");

const GiftPreview = ({ image }: Readonly<{ image: Blob }>): ReactElement => {
  const attach = useCallback((node: HTMLImageElement | null): (() => void) | undefined => {
    if (!node) return;
    const url: string = URL.createObjectURL(image);
    node.src = url;
    return () => URL.revokeObjectURL(url);
  }, [image]);

  // The image is read through an authenticated API and rendered from a browser Blob URL.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={attach} alt="선물한 사인 이미지" className="absolute inset-0 h-full w-full object-contain" />;
};

const GiftDetails = ({ gift, creator, close }: Readonly<{
  gift: SentGift; creator: SimpleMember; close: () => void;
}>): ReactElement => {
  const request = useMemberRequest();
  const key = [...memberQueryKey, "sent-gift", creator.id, gift.id] as const;
  const url: string = `${sentGiftsUrl}/${gift.id}`;
  const detail = useQuery({
    queryKey: key, gcTime: 0, retry: false, refetchOnMount: "always",
    queryFn: async ({ signal }): Promise<SentGiftDetail> =>
      (await request<SentGiftDetail>({ url, method: "GET", signal })).data,
  });
  const image = useQuery({
    queryKey: [...key, "image"], enabled: detail.data?.hasImage === true && !detail.isFetching,
    gcTime: 0, retry: false, refetchOnMount: "always",
    queryFn: async ({ signal }): Promise<Blob> => {
      const { data } = await request<Blob>({ url: `${url}/image`, method: "GET", responseType: "blob", signal });
      if (!data.size || data.type !== "image/png") throw new Error("Invalid signature PNG");
      const bitmap: ImageBitmap = await createImageBitmap(data);
      bitmap.close();
      return data;
    },
  });
  const busy: boolean = detail.isFetching || detail.isPaused || image.isFetching || image.isPaused;
  const content = detail.data;

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) close(); }}>
      <DialogContent aria-busy={busy} showCloseButton={false}
        className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto rounded-2xl p-0 sm:max-w-lg">
        <header className="border-b border-border bg-primary/5 px-5 py-4 sm:px-6">
          <DialogTitle className="wrap-anywhere text-lg font-semibold">
            {gift.fanNickname ?? "탈퇴한 팬"}에게 보낸 사인
          </DialogTitle>
          <DialogDescription className="mt-1 text-xs">
            <time dateTime={gift.giftedAt}>{dateFormat.format(new Date(gift.giftedAt))}</time>
          </DialogDescription>
        </header>
        <div className="grid gap-3 px-5 py-4 sm:px-6 [&>div:first-child]:mt-0">
          {detail.isError && (
            <div className="space-y-2">
              <p role="alert">선물 내용을 불러오지 못했습니다.</p>
              <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void detail.refetch()}>
                다시 시도
              </Button>
            </div>
          )}
          {(detail.isPending || detail.isFetching) && <p role="status">선물 내용을 불러오는 중입니다.</p>}
          {!detail.isFetching && !detail.isError && content?.deleted && <p role="status">팬이 보관함에서 삭제한 사인입니다.</p>}
          {!detail.isFetching && !detail.isError && content && !content.deleted && (
            <>
              <SignatureGiftCard recipient={gift.recipientNickname} sender={creator.nickname}
                senderRole={creator.role} message={content.message}>
                {image.data && !image.isError && !image.isFetching ? <GiftPreview image={image.data} /> : (
                  <p className="px-3 text-center text-sm" role={image.isError ? "alert" : "status"}>
                    {image.isError ? "사인 이미지를 불러오지 못했습니다." :
                      content.hasImage ? "사인 이미지를 불러오는 중입니다." : "표시할 사인 이미지가 없습니다."}
                  </p>
                )}
              </SignatureGiftCard>
              {image.isError && (
                <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void detail.refetch()}>
                  이미지 다시 확인
                </Button>
              )}
            </>
          )}
        </div>
        <footer className="flex justify-end border-t border-border px-5 py-3 sm:px-6">
          <Button type="button" variant="outline" disabled={busy} onClick={close}>닫기</Button>
        </footer>
      </DialogContent>
    </Dialog>
  );
};

export const SentGifts = (): ReactElement => {
  const { session } = useAuthSession();
  const request = useMemberRequest();
  const [page, setPage] = useState<number>(0);
  const [selected, setSelected] = useState<SentGift | null>(null);
  const creator: SimpleMember | undefined = session?.simpleMember;
  const list = useQuery({
    queryKey: [...memberQueryKey, "sent-gifts", creator?.id, page],
    enabled: creator?.role === "CREATOR",
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnMount: true,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
    queryFn: async ({ signal }): Promise<SentGiftPage> =>
      (await request<SentGiftPage>({ url: `${sentGiftsUrl}?page=${page}&size=20`, method: "GET", signal })).data,
  });
  useLayoutEffect(() => () => setSelected(null), []);
  const busy: boolean = list.isFetching || list.isPaused;
  const data = list.data;

  return (
    <div className="space-y-4" aria-busy={busy}>
      {data && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-primary/8 px-4 py-3.5">
          <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-foreground">
            <Gift aria-hidden="true" className="size-4 shrink-0 text-primary" />
            총 선물한 사인
          </span>
          <span className="shrink-0 text-sm text-primary">
            <strong className="text-2xl font-semibold leading-none tabular-nums">{countFormat.format(data.totalCount)}</strong>개
          </span>
        </div>
      )}
      {list.isPending && (
        <div role="status" aria-label="선물 내역을 불러오는 중입니다." className="space-y-3">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      )}
      {list.isError && (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-destructive">선물 내역을 불러오지 못했습니다.</p>
          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void list.refetch()}>다시 시도</Button>
        </div>
      )}
      {data?.totalCount === 0 && (
        <p className="grid min-h-24 place-items-center rounded-xl border border-dashed border-border px-4 text-center text-sm text-muted-foreground">
          아직 선물한 사인이 없습니다.
        </p>
      )}
      {data && data.items.length > 0 && (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
          {data.items.map((gift) => (
            <li key={gift.id}>
              <button type="button" disabled={busy} onClick={() => setSelected(gift)}
                className="group grid min-h-16 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 bg-background/40 px-4 py-3 text-left transition-colors hover:bg-accent/70 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:opacity-60 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-x-5">
                <span className="col-start-1 row-start-1 min-w-0 wrap-anywhere">
                  <span className="block text-sm font-semibold">{gift.fanNickname ?? "탈퇴한 팬"}</span>
                  {gift.recipientNickname !== gift.fanNickname && (
                    <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">카드 이름 · {gift.recipientNickname}</span>
                  )}
                </span>
                <span className="col-start-1 row-start-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground sm:col-start-2 sm:row-start-1 sm:justify-end">
                  <time dateTime={gift.giftedAt} className="tabular-nums">{dateFormat.format(new Date(gift.giftedAt))}</time>
                  {gift.deleted && <span className="rounded-md bg-muted px-1.5 py-0.5">보관함에서 삭제됨</span>}
                </span>
                <ChevronRight aria-hidden="true" className="col-start-2 row-span-2 row-start-1 size-4 text-muted-foreground group-hover:text-primary sm:col-start-3 sm:row-span-1" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {data && data.totalPages > 1 && (
        <nav aria-label="선물 내역 페이지" className="flex items-center justify-center gap-3 pt-1">
          <Button type="button" variant="outline" size="sm" disabled={busy || page === 0} onClick={() => setPage(page - 1)}>이전</Button>
          <span className="text-sm tabular-nums">{page + 1} / {data.totalPages}</span>
          <Button type="button" variant="outline" size="sm" disabled={busy || page + 1 >= data.totalPages} onClick={() => setPage(page + 1)}>다음</Button>
        </nav>
      )}
      {selected && creator && <GiftDetails key={selected.id} gift={selected} creator={creator} close={() => setSelected(null)} />}
    </div>
  );
};
