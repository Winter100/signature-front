"use client";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { MemberNickname } from "@/app/_features/components/member-nickname";
import { SignatureGiftCard } from "@/app/_features/components/signature-gift-card";
import { RepresentativeSignatureBadge, SavedSignatureImage, SavedSignatureListSkeleton } from "@/app/_features/components/saved-signature";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useRouter } from "next/navigation";
import { useIsFetching, useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Gift, Inbox, MessageSquare, PencilLine } from "lucide-react";
import { signatureHeight, signatureWidth, useSignatureCanvas } from "@/app/_features/hooks/use-signature-canvas";
import { useLayoutEffect, useRef, useState, type FormEvent, type PointerEvent, type ReactElement } from "react";
import { useMemberRequest } from "@/app/_features/hooks/member-request";
import { activitySummaryQueryKey, memberQueryKey, useAuthSession } from "@/app/_features/providers/auth-provider";
import type { ReceivedRequest } from "@/app/mypage/received-requests/_features/data/received-requests";
import { uploadSignatureImage } from "@/app/_features/upload-signature-image";
import { SignatureTools, useSignatureTools } from "@/app/_features/hooks/use-signature-tools";
import { loadSignatureBitmap, usePersonalSignatures } from "@/app/_features/hooks/use-personal-signatures";
import { GiftConfirmationDialog } from "./gift-confirmation-dialog";

type GiftDraft = Readonly<{ canvas: HTMLCanvasElement; signature: string; message: string | null }>;
const receivedRequestsPath = "/mypage/received-requests";

export const GiftForm = ({ request, requestBusy }: Readonly<{ request: ReceivedRequest; requestBusy: boolean }>): ReactElement => {
  const [error, setError] = useState<string>("");
  const [message, setMessage] = useState<string>(request.signInscription ?? "");
  const [confirmation, setConfirmation] = useState<GiftDraft | null>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const eraserIndicator = useRef<HTMLSpanElement>(null);
  const previewFrame = useRef<number | null>(null);
  const visible = useRef<boolean>(false);
  const tools = useSignatureTools();
  const { session } = useAuthSession();
  const { list: personalSignatures, queryKey: personalSignatureKey } = usePersonalSignatures();
  const loadingSample = useRef<AbortController | null>(null);
  const [samplePending, setSamplePending] = useState<boolean>(false);
  const [sampleOpen, setSampleOpen] = useState<boolean>(false);
  const [hasSignature, setHasSignature] = useState<boolean>(false);
  const sending = useRef<boolean>(false);
  const router = useRouter();
  const memberRequest = useMemberRequest();
  const queryClient = useQueryClient();
  const { canvas, canvasProps, hasSignatureRef, activePointer, markSignature, clearCanvas } = useSignatureCanvas(
    (hasInk: boolean): void => {
      setError("");
      setHasSignature(hasInk);
    },
    tools.pen,
  );
  useLayoutEffect(() => {
    visible.current = true;
    return () => {
      visible.current = false;
      loadingSample.current?.abort();
      loadingSample.current = null;
      if (previewFrame.current !== null) {
        cancelAnimationFrame(previewFrame.current);
        previewFrame.current = null;
      }
    };
  }, []);

  const refreshPreview = (): void => {
    if (previewFrame.current !== null) return;
    previewFrame.current = requestAnimationFrame(() => {
      previewFrame.current = null;
      const target = preview.current?.getContext("2d");
      if (!target || !canvas.current) return;
      target.clearRect(0, 0, signatureWidth, signatureHeight);
      target.drawImage(canvas.current, 0, 0);
    });
  };

  const hideEraserIndicator = (): void => {
    if (eraserIndicator.current) eraserIndicator.current.hidden = true;
  };

  const updateEraserIndicator = (event: PointerEvent<HTMLCanvasElement>): void => {
    const indicator = eraserIndicator.current;
    if (!indicator || !event.isPrimary) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) {
      hideEraserIndicator();
      return;
    }
    indicator.style.left = `${x * 100}%`;
    indicator.style.top = `${y * 100}%`;
    indicator.hidden = false;
  };

  const recipient: string = request.nickname?.trim() || request.fan.nickname || "응원해 주는 팬";
  const mutationKey = ["signature-gift", request.creator.id, request.id] as const;
  const sendingCount: number = useIsMutating({ mutationKey, exact: true });
  const thumbnailsFetching: number = useIsFetching({
    queryKey: personalSignatureKey,
    predicate: ({ queryKey }) => queryKey.at(-1) === "image",
  });
  const gift = useMutation({
    mutationKey,
    retry: false,
    mutationFn: async (draft: GiftDraft): Promise<void> => {
      if (request.status !== "PENDING") throw new Error("Expected a pending sign request");
      const imageKey: string = await uploadSignatureImage(draft.canvas, memberRequest);
      await memberRequest<void>({
        method: "POST",
        url: `/api/v1/sign/request/${request.id}/gift`,
        data: { imageKey, message: draft.message },
      });
    },
    onSuccess: (): void => {
      const receivedKey = [...memberQueryKey, "received-sign-requests", request.creator.id] as const;
      queryClient.setQueryData<readonly ReceivedRequest[]>([...receivedKey, "PENDING"], (requests) =>
        requests?.filter(({ id }) => id !== request.id),
      );
      void queryClient.invalidateQueries({ queryKey: receivedKey, refetchType: "none" });
      void queryClient.invalidateQueries({ queryKey: [...memberQueryKey, "sent-gifts", request.creator.id] });
      void queryClient.invalidateQueries({ queryKey: activitySummaryQueryKey });
      void queryClient.invalidateQueries({ queryKey: [...memberQueryKey, "sent-sign-requests", request.fan.id] });
      void queryClient.invalidateQueries({ queryKey: [...memberQueryKey, "received-signatures", request.fan.id] });
      if (visible.current) router.replace(receivedRequestsPath);
      else void queryClient.invalidateQueries({ queryKey: receivedKey });
    },
    onError: (): void => {
      sending.current = false;
    },
  });
  const transmitting: boolean = sendingCount > 0 || gift.isPending || gift.isSuccess;
  const locked: boolean = transmitting || requestBusy || samplePending ||
    personalSignatures.isFetching || personalSignatures.isPaused || (sampleOpen && thumbnailsFetching > 0);
  const alreadyProcessed: boolean = isAxiosError(gift.error) && gift.error.response?.status === 409;

  const confirmationError: string | null = gift.isError
    ? alreadyProcessed
      ? "이미 처리된 사인 요청입니다."
      : isAxiosError(gift.error)
        ? "사인을 선물하지 못했습니다. 다시 시도해 주세요."
        : gift.error.message
    : null;

  const clear = (): void => {
    clearCanvas();
    refreshPreview();
  };

  const loadSample = async (selectedId?: number): Promise<void> => {
    if (loadingSample.current || sending.current || locked) return;
    if (!session) {
      setError("로그인 후 저장한 사인을 불러올 수 있습니다.");
      return;
    }
    const controller = new AbortController();
    loadingSample.current = controller;
    setSamplePending(true);
    setError("");
    try {
      let id: number | undefined = selectedId;
      if (id === undefined) {
        const entries = personalSignatures.isStale || !personalSignatures.data
          ? (await personalSignatures.refetch({ throwOnError: true })).data
          : personalSignatures.data;
        id = entries?.find((signature) => signature.representative)?.id;
        if (id === undefined) {
          setError("마이페이지의 사인 선택이나 사인 연습에서 대표 사인을 등록해 주세요.");
          return;
        }
      }

      if (controller.signal.aborted) return;
      const bitmap: ImageBitmap = await loadSignatureBitmap(memberRequest, id, controller.signal);
      try {
        if (controller.signal.aborted) return;
        const context: CanvasRenderingContext2D | null | undefined = canvas.current?.getContext("2d");
        if (!context) return;
        clear();
        context.drawImage(bitmap, 0, 0, signatureWidth, signatureHeight);
        markSignature();
        refreshPreview();
        setSampleOpen(false);
      } finally {
        bitmap.close();
      }
    } catch {
      if (controller.signal.aborted) return;
      setError(selectedId === undefined
        ? "대표 사인을 불러오지 못했습니다. 다시 시도해 주세요."
        : "선택한 사인을 불러오지 못했습니다. 다시 시도해 주세요.");
    } finally {
      if (loadingSample.current === controller) {
        loadingSample.current = null;
        setSamplePending(false);
      }
    }
  };
  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (locked || confirmation || activePointer.current || request.status !== "PENDING" || alreadyProcessed) return;

    if (!canvas.current || !hasSignatureRef.current) {
      setError("캔버스에 사인을 그리거나 샘플 사인을 사용해 주세요.");
      return;
    }
    const trimmed: string = message.trim();
    if (trimmed.length > 255) {
      setError("메시지는 255자 이내로 입력해 주세요.");
      return;
    }

    const snapshot = document.createElement("canvas");
    snapshot.width = signatureWidth;
    snapshot.height = signatureHeight;
    const context = snapshot.getContext("2d");
    if (!context) {
      setError("최종 미리보기를 만들지 못했습니다. 다시 시도해 주세요.");
      return;
    }
    context.drawImage(canvas.current, 0, 0);
    setError("");
    gift.reset();
    setConfirmation({ canvas: snapshot, signature: snapshot.toDataURL("image/png"), message: trimmed || null });
  };

  const confirmGift = (): void => {
    if (!confirmation || locked || alreadyProcessed || sending.current ||
      request.status !== "PENDING" || queryClient.isMutating({ mutationKey, exact: true }) > 0) return;
    sending.current = true;
    gift.mutate(confirmation);
  };

  return (
    <div aria-busy={locked} className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <Card asChild className="lg:flex lg:flex-col lg:self-stretch">
        <section aria-labelledby="gift-request">
          <h2 id="gift-request" className="flex items-center gap-2 font-display text-lg font-normal">
            <Inbox aria-hidden="true" className="size-4 text-primary" />
            받은 요청 내용
          </h2>
          <p className="mt-3 rounded-lg bg-primary/10 px-3 py-2 wrap-anywhere text-sm font-semibold text-primary">
            <MemberNickname nickname={request.fan.nickname} role={request.fan.role} />
          </p>
          <dl className="mt-3 flex flex-col gap-2 lg:flex-1">
            <div className="flex min-w-0 items-stretch overflow-hidden rounded-lg border border-border bg-background">
              <dt className="flex shrink-0 items-center border-r border-border bg-muted px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-muted-foreground">
                받는 분 이름
              </dt>
              <dd className="min-w-0 flex-1 truncate px-3 py-1.5 text-sm" title={request.nickname?.trim()}>
                {request.nickname?.trim()}
              </dd>
            </div>
            <div className="overflow-hidden rounded-lg border border-border bg-background">
              <dt className="border-b border-border bg-muted px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                사인에 넣을 문구
              </dt>
              <dd className="min-h-8 max-h-16 overflow-y-auto px-3 py-1.5 wrap-anywhere whitespace-pre-wrap text-sm">
                {request.signInscription?.trim() ? request.signInscription : null}
              </dd>
            </div>
            <div className="flex flex-1 flex-col overflow-hidden rounded-lg border border-border bg-background">
              <dt id="gift-fan-message" className="border-b border-border bg-muted px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                팬이 보낸 메시지
              </dt>
              <dd className="relative min-h-24 flex-1">
                <div
                  role="region"
                  aria-labelledby="gift-fan-message"
                  tabIndex={request.messageToCreator?.trim() ? 0 : undefined}
                  className="absolute inset-0 overflow-y-auto overscroll-contain px-3 py-2 wrap-anywhere whitespace-pre-wrap text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                >
                  {request.messageToCreator?.trim() ? request.messageToCreator : null}
                </div>
              </dd>
            </div>
          </dl>
        </section>
      </Card>
      <Card asChild>
        <section aria-labelledby="gift-preview">
          <h2 id="gift-preview" className="flex items-center gap-2 font-display text-lg font-normal">
            <Gift aria-hidden="true" className="size-4 text-primary" />
            선물 카드
          </h2>
          <SignatureGiftCard recipient={recipient} sender={request.creator.nickname} senderRole={request.creator.role} message={message.trim()} compactMessage>
            <canvas ref={preview} width={signatureWidth} height={signatureHeight} aria-label="실시간 사인 미리보기"
              className="pointer-events-none absolute inset-0 h-full w-full object-contain" />
            {!hasSignature && <p className="px-3 text-center text-sm break-keep text-[#685e76]">사인을 그리면 여기에 표시됩니다.</p>}
          </SignatureGiftCard>
        </section>
      </Card>
      <Card asChild className="lg:col-span-2">
        <section aria-labelledby="gift-drawing">
          <h2 id="gift-drawing" className="flex items-center gap-2 font-display text-lg font-normal">
            <PencilLine aria-hidden="true" className="size-4 text-primary" />
            사인 그리기
          </h2>
          <SignatureTools tools={tools} disabled={locked || confirmation !== null} onClear={clear}>
            <Button type="button" size="sm" variant="outline" onClick={() => void loadSample()}>
              대표사인 불러오기
            </Button>
            <Dialog open={sampleOpen} onOpenChange={(open) => {
              if (locked || loadingSample.current) return;
              setError("");
              setSampleOpen(open);
            }}>
              <DialogTrigger asChild>
                <Button type="button" size="sm" variant="outline">사인 선택 불러오기</Button>
              </DialogTrigger>
              <DialogContent aria-busy={locked} showCloseButton={!locked} className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
                <DialogTitle className="pr-8">사인 선택 불러오기</DialogTitle>
                <DialogDescription>선물 캔버스에 넣을 사인을 선택해 주세요.</DialogDescription>
                {!session && <p>로그인 후 저장한 사인을 불러올 수 있습니다.</p>}
                {session && personalSignatures.isPending && <SavedSignatureListSkeleton label="사인을 불러오는 중입니다." />}
                {session && personalSignatures.isError && <p role="alert">저장한 사인 목록을 불러오지 못했습니다.</p>}
                {session && personalSignatures.data?.length === 0 && <p>등록된 사인이 없습니다.</p>}
                {samplePending && <Skeleton label="선택한 사인을 불러오는 중입니다." className="h-4 w-40 max-w-full" />}
                {error && <p role="alert" className="text-destructive">{error}</p>}
                {session && Boolean(personalSignatures.data?.length) && (
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {personalSignatures.data?.map((signature) => {
                      const title: string = signature.title ?? `사인 #${signature.id}`;
                      return (
                        <li key={signature.id}>
                          <button type="button" aria-label={`${title} 불러오기`} disabled={locked}
                            onClick={() => void loadSample(signature.id)}
                            className="grid w-full gap-2 rounded-lg border border-border p-2 text-left hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50">
                            <SavedSignatureImage id={signature.id} alt="" />
                            <span className="flex flex-wrap items-center gap-2">
                              <span className="min-w-0 font-semibold wrap-anywhere">{title}</span>
                              {signature.representative && <RepresentativeSignatureBadge />}
                            </span>
                            {signature.description && <span className="whitespace-pre-wrap wrap-anywhere">{signature.description}</span>}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </DialogContent>
            </Dialog>
          </SignatureTools>
          <div className="relative mx-auto mt-3 w-full max-w-3xl overflow-hidden rounded-xl border border-border">
            <canvas
              {...canvasProps}
              aria-label="사인 그리기 영역"
              aria-disabled={locked || confirmation !== null}
              inert={locked || confirmation !== null}
              onPointerDown={(event) => {
                if (locked || confirmation || sending.current || loadingSample.current) return;
                updateEraserIndicator(event);
                canvasProps.onPointerDown?.(event);
                refreshPreview();
              }}
              onPointerMove={(event) => {
                if (locked || confirmation) return;
                updateEraserIndicator(event);
                if (!activePointer.current) return;
                canvasProps.onPointerMove?.(event);
                refreshPreview();
              }}
              onPointerEnter={updateEraserIndicator}
              onPointerLeave={hideEraserIndicator}
              onPointerUp={(event) => {
                canvasProps.onPointerUp?.(event);
                if (event.pointerType !== "mouse") hideEraserIndicator();
              }}
              onPointerCancel={(event) => {
                canvasProps.onPointerCancel?.(event);
                hideEraserIndicator();
              }}
              aria-describedby={error && !sampleOpen ? "drawing-error" : undefined}
              className={`block h-auto w-full touch-none bg-white text-black${tools.pen.erase ? " cursor-none" : ""}`}
            />
            {tools.pen.erase && !locked && confirmation === null && (
              <span
                ref={eraserIndicator}
                aria-hidden="true"
                hidden
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/30 ring-1 ring-black/70"
                style={{
                  width: `${tools.pen.width * 100 / signatureWidth}%`,
                  height: `${tools.pen.width * 100 / signatureHeight}%`,
                }}
              />
            )}
          </div>
          {error && !sampleOpen && <p id="drawing-error" role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
        </section>
      </Card>
      <Card asChild className="lg:col-span-2">
        <form onSubmit={handleSubmit}>
          <Label htmlFor="gift-message" className="mb-3 flex items-center gap-2">
            <MessageSquare aria-hidden="true" className="size-4 text-primary" />
            <span className="font-display text-lg font-normal">메시지</span>
            <span className="text-xs font-normal text-muted-foreground">(선택)</span>
          </Label>
          <Textarea
            id="gift-message"
            name="message"
            rows={3}
            maxLength={255}
            value={message}
            onChange={(event) => setMessage(event.currentTarget.value)}
            disabled={locked || confirmation !== null}
            className="h-28 resize-none overflow-y-auto"
            placeholder="팬에게 전하고 싶은 말을 적어 보세요."
          />
          <div className="mt-4 flex justify-end border-t border-border pt-3">
            <Button type="submit" size="lg" className="rounded-lg px-4 text-sm"
              disabled={locked || confirmation !== null || !hasSignature || request.status !== "PENDING" || alreadyProcessed}>
              {transmitting ? "선물 보내는 중…" : "선물하기"}
            </Button>
          </div>
        </form>
      </Card>
      <GiftConfirmationDialog
        confirmation={confirmation}
        creator={request.creator}
        recipient={recipient}
        locked={locked}
        transmitting={transmitting}
        alreadyProcessed={alreadyProcessed}
        errorMessage={confirmationError}
        receivedRequestsPath={receivedRequestsPath}
        onClose={() => {
          if (!locked && !sending.current && !alreadyProcessed) setConfirmation(null);
        }}
        onCancel={() => setConfirmation(null)}
        onConfirm={confirmGift}
        onReturn={() => void queryClient.invalidateQueries({
          queryKey: [...memberQueryKey, "received-sign-requests"],
          refetchType: "none",
        })}
      />
    </div>
  );
};
