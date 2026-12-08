"use client";

import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Gift } from "lucide-react";
import { useCallback, useRef, useState, type FormEvent, type ReactElement } from "react";
import { MemberNickname, type MemberRole } from "@/app/_features/components/member-nickname";
import { ProfileAvatar } from "@/app/_features/components/profile-avatar";
import { SignatureGiftCard } from "@/app/_features/components/signature-gift-card";
import { useMemberRequest } from "@/app/_features/hooks/member-request";
import { signatureHeight, signatureWidth } from "@/app/_features/hooks/use-signature-canvas";
import { memberQueryKey, useAuthSession } from "@/app/_features/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { createGiftCardPng, createSignaturePng, downloadPng } from "../download-signature";

type Creator = Readonly<{ id: number; nickname: string | null; profileImage: string | null; role?: MemberRole | null }>;
type StoredSignature = Readonly<{
  id: number;
  image: string | null;
  imageKey: string | null;
  description: string | null;
  message: string | null;
  createdAt: string;
  recipientNickname?: string | null;
  creatorNickname?: string | null;
  creator?: Creator | null;
}>;
type CreatorGroupKey = number | "unknown";
type CreatorGroup = Readonly<{ creator: Creator | null; signatures: StoredSignature[] }>;
type Feedback = Readonly<{ id: number; type: "success" | "error"; message: string }>;

const dateFormat = new Intl.DateTimeFormat("ko-KR", { dateStyle: "long", timeZone: "Asia/Seoul" });
const legacyPngPrefix = "data:image/png;base64,";
const memoLimit = 255;
const unknownCreator = "크리에이터 정보 없음";
const unknownRecipient = "받는 분 정보 없음";

const groupByCreator = (signatures: readonly StoredSignature[]): Map<CreatorGroupKey, CreatorGroup> => {
  const groups = new Map<CreatorGroupKey, CreatorGroup>();
  // The API sorts by creation date and ID, so the first entry of each group is its latest.
  for (const signature of signatures) {
    const creator: Creator | null = signature.creator ?? null;
    const key: CreatorGroupKey = creator?.id ?? "unknown";
    const group: CreatorGroup | undefined = groups.get(key);
    if (group) group.signatures.push(signature);
    else groups.set(key, { creator, signatures: [signature] });
  }
  return groups;
};

const StoredSignatureImage = ({ image }: Readonly<{ image: Blob }>): ReactElement => {
  const setImageSource = useCallback((node: HTMLImageElement | null): (() => void) | undefined => {
    if (!node) return;
    const url: string = URL.createObjectURL(image);
    node.src = url;
    return (): void => URL.revokeObjectURL(url);
  }, [image]);

  // The Next.js optimizer cannot access a browser Blob URL.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={setImageSource} alt="선물로 받은 사인" width={signatureWidth} height={signatureHeight}
    className="absolute inset-0 h-full w-full object-contain" />;
};

export const ReceivedSignatures = (): ReactElement => {
  const { session } = useAuthSession();
  const memberId: number | undefined = session?.simpleMember.id;
  const memberRequest = useMemberRequest();
  const queryClient = useQueryClient();
  const [selectedKey, setSelectedKey] = useState<CreatorGroupKey | null>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const running = useRef<boolean>(false);
  const listKey = [...memberQueryKey, "received-signatures", memberId] as const;
  const list = useQuery({
    queryKey: listKey,
    enabled: Boolean(session),
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnMount: "always",
    retry: false,
    queryFn: async ({ signal }): Promise<readonly StoredSignature[]> => {
      const { data } = await memberRequest<readonly StoredSignature[]>({
        method: "GET",
        url: "/api/v1/sign/gift",
        signal,
      });
      if (!Array.isArray(data)) throw new Error("Invalid stored signatures response");
      return data;
    },
  });

  const groups = groupByCreator(list.data ?? []);
  const selected: CreatorGroup | undefined = selectedKey === null ? undefined : groups.get(selectedKey);
  const images = useQueries({
    queries: (selected?.signatures ?? []).map((signature: StoredSignature) => ({
      queryKey: [...memberQueryKey, "signature-image", memberId, signature.id, signature.imageKey],
      enabled: Boolean(session && (signature.imageKey || signature.image?.startsWith(legacyPngPrefix))),
      staleTime: Infinity,
      gcTime: Infinity,
      retry: false,
      queryFn: async ({ signal }: { signal: AbortSignal }): Promise<Blob> => {
        const image: Blob = signature.imageKey
          ? (await memberRequest<Blob>({
              method: "GET", url: `/api/v1/sign/${signature.id}/image`, responseType: "blob", signal,
            })).data
          : await (await fetch(signature.image ?? "", { signal })).blob();
        if (image.type !== "image/png" || image.size === 0) throw new Error("Invalid signature PNG");
        const decoded: ImageBitmap = await createImageBitmap(image);
        decoded.close();
        return image;
      },
    })),
  });

  const loadingImages: boolean = images.some((image) => image.isFetching || image.isPaused);
  const locked: boolean = busy || list.isFetching || list.isPaused || loadingImages;

  const runAction = async (
    id: number, action: () => Promise<void>, errorMessage: string, successMessage?: string,
  ): Promise<void> => {
    if (locked || running.current) return;
    running.current = true;
    setBusy(true);
    setFeedback(null);
    try {
      await action();
      if (successMessage) setFeedback({ id, type: "success", message: successMessage });
    } catch {
      setFeedback({ id, type: "error", message: errorMessage });
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  const saveMemo = (event: FormEvent<HTMLFormElement>, id: number): void => {
    event.preventDefault();
    const raw: FormDataEntryValue | null = new FormData(event.currentTarget).get("memo");
    if (typeof raw !== "string") return;
    const description: string = raw.trim();
    void runAction(id, async (): Promise<void> => {
      await memberRequest<void>({
        method: "PUT", url: `/api/v1/sign/${id}`, data: { description },
      });
      queryClient.setQueryData<readonly StoredSignature[]>(listKey, (current) =>
        current?.map((item: StoredSignature): StoredSignature =>
          item.id === id ? { ...item, description: description || null } : item));
    }, "메모를 저장하지 못했습니다. 다시 시도해 주세요.", "메모를 저장했습니다.");
  };

  const download = (signature: StoredSignature, image: Blob, fullCard: boolean): void => {
    void runAction(signature.id, async (): Promise<void> => {
      const png: Blob = await (fullCard ? createGiftCardPng(image, {
        recipient: signature.recipientNickname ?? unknownRecipient,
        sender: signature.creatorNickname ?? signature.creator?.nickname ?? unknownCreator,
        senderRole: signature.creator?.role,
        message: signature.message,
      }) : createSignaturePng(image));
      downloadPng(png, `${fullCard ? "gift-card" : "signature"}-${signature.id}.png`);
    }, "사인을 내려받지 못했습니다. 다시 시도해 주세요.");
  };

  if (list.isPending) {
    return <p role="status" className="text-sm text-muted-foreground">보관 중인 사인을 불러오는 중입니다.</p>;
  }

  if (list.isError || !list.data) {
    return (
      <div className="grid justify-items-start gap-3">
        <p role="alert" className="text-sm text-destructive">보관 중인 사인을 불러오지 못했습니다.</p>
        <Button type="button" variant="outline" disabled={locked} onClick={() => void list.refetch()}>다시 시도</Button>
      </div>
    );
  }

  if (groups.size === 0) {
    return (
      <div role="status" className="grid justify-items-center gap-4 rounded-xl border border-dashed border-border p-10 text-center">
        <Gift aria-hidden="true" className="size-6 text-primary" />
        <p className="text-sm font-bold">{list.isFetching ? "보관 중인 사인을 불러오는 중입니다." : "보관 중인 사인이 없습니다."}</p>
      </div>
    );
  }

  if (!selected) {
    return (
      <ul aria-label="사인을 받은 크리에이터" aria-busy={locked} className="flex flex-wrap gap-3">
        {Array.from(groups, ([key, { creator, signatures }]): ReactElement => (
          <li key={key} className="min-w-0 max-w-full">
            <Button type="button" variant="outline" disabled={locked} onClick={() => setSelectedKey(key)}
              className="h-auto max-w-full justify-start gap-3 px-3 py-2 text-left">
              <ProfileAvatar key={creator?.profileImage ?? ""} src={creator?.profileImage ?? null} size={36} />
              <MemberNickname nickname={creator?.nickname ?? unknownCreator} role={creator?.role} truncate className="flex-1 font-semibold" />
              <span className="shrink-0 text-sm text-muted-foreground">사인 {signatures.length}개</span>
            </Button>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div aria-busy={locked} className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="ghost" size="sm" className="gap-1.5 rounded-full bg-muted px-3 text-xs text-muted-foreground"
          disabled={locked} onClick={() => { setSelectedKey(null); setFeedback(null); }}>
          <ArrowLeft aria-hidden="true" /> 크리에이터 목록
        </Button>
        <h2 className="min-w-0 wrap-anywhere text-sm font-bold"><MemberNickname nickname={selected.creator?.nickname ?? unknownCreator} role={selected.creator?.role} /> · 사인 {selected.signatures.length}개</h2>
        <div className="group relative ml-auto">
          <button type="button" aria-label="사인 이름 안내" aria-describedby="stored-signature-names"
            className="grid size-7 place-items-center rounded-full bg-muted text-xs font-bold text-muted-foreground hover:bg-primary/10 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            <span aria-hidden="true">!</span>
          </button>
          <div id="stored-signature-names" role="tooltip"
            className="invisible absolute right-0 top-full z-10 w-max max-w-[calc(100vw-3rem)] pt-2 group-hover:visible group-focus-within:visible">
            <p className="rounded-lg bg-popover px-3 py-2 text-xs leading-relaxed text-popover-foreground shadow-md ring-1 ring-border">
              <strong>To.</strong> 요청한 닉네임<br />
              <strong>From.</strong> 선물 당시 크리에이터 이름
            </p>
          </div>
        </div>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2">
        {selected.signatures.map((signature: StoredSignature, index: number): ReactElement => {
          const image = images[index];
          const png: Blob | undefined = image.data;
          const status: Feedback | null = feedback?.id === signature.id ? feedback : null;
          return (
            <li key={signature.id} className="min-w-0">
              <Card className="h-full">
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" variant="outline" size="sm" disabled={locked || !png}
                    onClick={() => { if (png) download(signature, png, false); }}>사인 이미지만 내려받기</Button>
                  <Button type="button" variant="outline" size="sm" disabled={locked || !png}
                    onClick={() => { if (png) download(signature, png, true); }}>선물 카드 내려받기</Button>
                  <time dateTime={signature.createdAt} className="ml-auto shrink-0 whitespace-nowrap text-xs text-muted-foreground">
                    {dateFormat.format(new Date(signature.createdAt))}
                  </time>
                </div>
                <SignatureGiftCard
                  recipient={signature.recipientNickname ?? unknownRecipient}
                  sender={signature.creatorNickname ?? signature.creator?.nickname ?? unknownCreator}
                  senderRole={signature.creator?.role}
                  message={signature.message}
                >
                  {png ? <StoredSignatureImage image={png} /> : (
                    <div className="grid justify-items-center gap-2 p-3 text-center text-sm">
                      <p role={image.isError ? "alert" : "status"}>
                        {image.isFetching || image.isPaused ? "사인 이미지를 불러오는 중입니다."
                          : image.isError ? "사인 이미지를 불러오지 못했습니다." : "표시할 사인 이미지가 없습니다."}
                      </p>
                      {image.isError && (
                        <Button type="button" size="sm" variant="outline" disabled={locked} onClick={() => void image.refetch()}>
                          이미지 다시 시도
                        </Button>
                      )}
                    </div>
                  )}
                </SignatureGiftCard>
                <form onSubmit={(event) => saveMemo(event, signature.id)} className="mt-4 space-y-2">
                  <Textarea key={signature.description ?? ""} aria-label="내 메모" className="resize-none" name="memo"
                    defaultValue={signature.description ?? ""} maxLength={memoLimit}
                    onChange={() => { if (status?.type === "success") setFeedback(null); }}
                    disabled={locked} rows={2} placeholder="이 사인에 대한 소감이나 기억을 남겨 보세요." />
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <Button type="submit" size="sm" disabled={locked}>메모 저장</Button>
                    <span role="status">
                      {status?.type === "success" && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                          <Check aria-hidden="true" className="size-3.5" />
                          {status.message}
                        </span>
                      )}
                    </span>
                  </div>
                </form>
                {status?.type === "error" && (
                  <p className="mt-2 text-sm text-destructive" role="alert">{status.message}</p>
                )}
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
