"use client";

import { useRef, useState, type ReactElement, type SubmitEvent } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, Ellipsis, PenLine, Pencil, Trash2 } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { activitySummaryQueryKey } from "@/app/_features/providers/auth-provider";
import {
  personalSignaturesPath, signatureDescriptionMaxLength, signatureTitleMaxLength,
  usePersonalSignatures, type PersonalSignature,
} from "@/app/_features/hooks/use-personal-signatures";
import { RepresentativeSignatureBadge, SavedSignatureImage, SavedSignatureListSkeleton } from "@/app/_features/components/saved-signature";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const dateFormat = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeZone: "Asia/Seoul" });
type SignatureAction = Readonly<{ kind: "edit" | "delete"; signature: PersonalSignature }>;
type Metadata = Readonly<{ title: string | null; description: string | null }>;
type RepresentativeChange = Readonly<{ id: number; selected: boolean }>;
type SignatureChange =
  | Readonly<{ kind: "edit"; id: number; metadata: Metadata }>
  | Readonly<{ kind: "delete"; id: number }>;

const SignatureError = ({ message }: Readonly<{ message: string }>): ReactElement => (
  <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs leading-relaxed text-destructive">
    <CircleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
    <span>{message}</span>
  </p>
);

export const SignatureSelection = (): ReactElement => {
  const { list, queryKey, request } = usePersonalSignatures();
  const queryClient = useQueryClient();
  const [action, setAction] = useState<SignatureAction | null>(null);
  const changingRepresentative = useRef<boolean>(false);
  const manageButton = useRef<HTMLElement | null>(null);
  const representative = useMutation({
    retry: false,
    mutationFn: async ({ id, selected }: RepresentativeChange): Promise<void> => {
      await request<void>({
        method: selected ? "PUT" : "DELETE",
        url: `${personalSignaturesPath}/${id}/representative`,
      });
    },
    onSuccess: async (_result, { id, selected }): Promise<void> => {
      await queryClient.cancelQueries({ queryKey, exact: true });
      queryClient.setQueryData<readonly PersonalSignature[]>(queryKey, (items) =>
        items?.map((item) => {
          if (selected) return { ...item, representative: item.id === id };
          return item.id === id ? { ...item, representative: false } : item;
        }),
      );
      if (selected) void queryClient.invalidateQueries({ queryKey: activitySummaryQueryKey });
      await queryClient.invalidateQueries({ queryKey, exact: true });
    },
    onSettled: (): void => {
      changingRepresentative.current = false;
    },
  });
  const change = useMutation({
    retry: false,
    mutationFn: async (input: SignatureChange): Promise<void> => {
      const url: string = `${personalSignaturesPath}/${input.id}`;
      if (input.kind === "delete") {
        await request<void>({ method: "DELETE", url });
      } else {
        await request<void>({ method: "PUT", url, data: input.metadata });
      }
    },
    onSuccess: async (_result, input): Promise<void> => {
      void queryClient.invalidateQueries({ queryKey: activitySummaryQueryKey });
      await queryClient.cancelQueries({ queryKey, exact: true });
      const detailKey = [...queryKey, input.id] as const;
      if (input.kind === "delete") {
        queryClient.setQueryData<readonly PersonalSignature[]>(queryKey, (items) =>
          items?.filter((item) => item.id !== input.id));
        queryClient.removeQueries({ queryKey: detailKey });
      } else {
        queryClient.setQueryData<readonly PersonalSignature[]>(queryKey, (items) =>
          items?.map((item) => item.id === input.id ? { ...item, ...input.metadata } : item));
        void queryClient.invalidateQueries({ queryKey: detailKey, exact: true });
      }
      setAction(null);
      void queryClient.invalidateQueries({ queryKey, exact: true });
    },
  });

  const busy: boolean = representative.isPending || change.isPending;

  const toggleRepresentative = (signature: PersonalSignature): void => {
    if (busy || changingRepresentative.current) return;
    changingRepresentative.current = true;
    representative.mutate({ id: signature.id, selected: !signature.representative });
  };

  const openAction = (next: SignatureAction): void => {
    if (busy || changingRepresentative.current) return;
    change.reset();
    manageButton.current = document.getElementById(`manage-signature-${next.signature.id}`);
    setAction(next);
  };

  const submitChange = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!action || change.isPending) return;
    const id: number = action.signature.id;
    if (action.kind === "delete") {
      change.mutate({ kind: "delete", id });
      return;
    }
    const data: FormData = new FormData(event.currentTarget);
    const title: string | null = String(data.get("title") ?? "").trim() || null;
    const description: string | null = String(data.get("description") ?? "").trim() || null;
    change.mutate({ kind: "edit", id, metadata: { title, description } });
  };

  if (list.isPending) return <SavedSignatureListSkeleton label="저장한 사인을 불러오는 중입니다." />;
  if (list.isError) return <SignatureError message="저장한 사인을 불러오지 못했습니다." />;
  if (list.data.length === 0) return (
    <div className="grid justify-items-center gap-4 rounded-xl border border-dashed border-border bg-background px-4 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-primary/15 text-primary">
        <PenLine aria-hidden="true" className="size-5" />
      </span>
      <p className="text-sm font-bold">등록된 사인이 없습니다.</p>
      <Button asChild variant="outline"><Link id="empty-signatures-practice" href="/mypage/signature-practice">사인 연습</Link></Button>
    </div>
  );

  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-2">
        {list.data.map((signature) => {
          const title: string | undefined = signature.title?.trim() || undefined;
          const displayTitle: string = title ?? "제목 없는 사인";
          return (
            <li key={signature.id} className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-background/45 p-3 sm:p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="min-w-0 wrap-anywhere text-sm font-semibold">{displayTitle}</p>
                    {signature.representative && <RepresentativeSignatureBadge />}
                  </div>
                  <time dateTime={signature.createdAt} className="block text-xs text-muted-foreground">
                    {dateFormat.format(new Date(signature.createdAt))}
                  </time>
                </div>
                <DropdownMenu.Root modal={false}>
                  <DropdownMenu.Trigger asChild>
                    <Button id={`manage-signature-${signature.id}`} type="button" size="icon" variant="ghost"
                      disabled={busy} aria-label={`${displayTitle} 관리`}>
                      <Ellipsis aria-hidden="true" />
                    </Button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Content align="end" sideOffset={4}
                      onCloseAutoFocus={(event) => { if (manageButton.current) event.preventDefault(); }}
                      className="z-50 min-w-32 rounded-lg border border-border bg-popover p-1 text-sm text-popover-foreground shadow-lg">
                      <DropdownMenu.Item onSelect={() => openAction({ kind: "edit", signature })}
                        className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 outline-none data-highlighted:bg-accent">
                        <Pencil aria-hidden="true" className="size-3.5" /> 수정
                      </DropdownMenu.Item>
                      <DropdownMenu.Item onSelect={() => openAction({ kind: "delete", signature })}
                        className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-destructive outline-none data-highlighted:bg-destructive/10">
                        <Trash2 aria-hidden="true" className="size-3.5" /> 삭제
                      </DropdownMenu.Item>
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>
              </div>
              <Dialog>
                <DialogTrigger asChild>
                  <button type="button" aria-label={`${title ?? "사인"} 자세히 보기`}
                    className="block w-full rounded-lg focus-visible:outline-2 focus-visible:outline-ring">
                    <SavedSignatureImage id={signature.id} alt="" />
                  </button>
                </DialogTrigger>
                <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
                  <DialogTitle className={title ? "pr-8 wrap-anywhere" : "sr-only"}>{title ?? "사인 자세히 보기"}</DialogTitle>
                  <SavedSignatureImage id={signature.id} alt={title ?? "저장한 사인"} />
                  {signature.representative && <div><RepresentativeSignatureBadge /></div>}
                  <DialogDescription className="whitespace-pre-wrap wrap-anywhere">
                    {signature.description || "등록한 설명이 없습니다."}
                  </DialogDescription>
                </DialogContent>
              </Dialog>
              {signature.description && <p className="whitespace-pre-wrap wrap-anywhere text-sm text-muted-foreground">{signature.description}</p>}
              <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border pt-3">
                <Button asChild size="sm" variant="secondary" className="h-9 font-sans text-[11px]">
                  <Link href={`/mypage/signature-practice?signature=${signature.id}`}>따라 그리기</Link>
                </Button>
                <Button type="button" size="sm" variant="outline" className="h-9 font-sans text-[11px]" disabled={busy}
                  onClick={() => toggleRepresentative(signature)}>
                  {signature.representative ? "대표 사인 해제" : "대표 사인으로 지정"}
                </Button>
              </div>
              {representative.isError && representative.variables?.id === signature.id && (
                <SignatureError message={representative.variables.selected
                  ? "대표 사인을 지정하지 못했습니다. 다시 시도해 주세요."
                  : "대표 사인을 해제하지 못했습니다. 다시 시도해 주세요."} />
              )}
            </li>
          );
        })}
      </ul>
      <Dialog open={action !== null} onOpenChange={(open) => { if (!open && !change.isPending) setAction(null); }}>
        {action && (
          <DialogContent showCloseButton={false} className="sm:max-w-lg" onCloseAutoFocus={(event) => {
            event.preventDefault();
            const trigger: HTMLElement | null = manageButton.current;
            manageButton.current = null;
            const nextFocus: HTMLElement | null = trigger?.isConnected
              ? trigger
              : document.querySelector<HTMLElement>('[id^="manage-signature-"], #empty-signatures-practice');
            nextFocus?.focus();
          }}>
            <DialogTitle>{action.kind === "edit" ? "사인 수정" : "사인 삭제"}</DialogTitle>
            <DialogDescription>
              {action.kind === "edit" ? "사인의 제목과 설명을 수정할 수 있습니다." : "이 사인을 삭제하시겠어요?"}
            </DialogDescription>
            <form className="space-y-4" onSubmit={submitChange}>
              {action.kind === "edit" && (
                <fieldset disabled={change.isPending} className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-signature-title">제목 (선택)</Label>
                    <Input id="edit-signature-title" name="title" maxLength={signatureTitleMaxLength}
                      defaultValue={action.signature.title ?? ""} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-signature-description">설명 (선택)</Label>
                    <Textarea id="edit-signature-description" name="description" maxLength={signatureDescriptionMaxLength}
                      defaultValue={action.signature.description ?? ""} rows={3} className="resize-none" />
                  </div>
                </fieldset>
              )}
              {change.isError && (
                <SignatureError message={action.kind === "edit"
                  ? "사인을 수정하지 못했습니다. 다시 시도해 주세요."
                  : "사인을 삭제하지 못했습니다. 다시 시도해 주세요."} />
              )}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" disabled={change.isPending} onClick={() => setAction(null)}>취소</Button>
                <Button type="submit" variant={action.kind === "delete" ? "destructive" : "default"} disabled={change.isPending}>
                  {action.kind === "edit" ? "저장" : "삭제"}
                </Button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
};
