"use client";

import { useState, type FormEvent, type ReactElement } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PenLine } from "lucide-react";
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
type SignatureChange =
  | Readonly<{ kind: "edit"; id: number; metadata: Metadata }>
  | Readonly<{ kind: "delete"; id: number }>;

export const SignatureSelection = (): ReactElement => {
  const { list, queryKey, request } = usePersonalSignatures();
  const queryClient = useQueryClient();
  const [action, setAction] = useState<SignatureAction | null>(null);
  const representative = useMutation({
    retry: false,
    mutationFn: async (id: number): Promise<void> => {
      await request<void>({ method: "PUT", url: `${personalSignaturesPath}/${id}/representative` });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: activitySummaryQueryKey });
      return queryClient.invalidateQueries({ queryKey });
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

  const openAction = (next: SignatureAction): void => {
    change.reset();
    setAction(next);
  };

  const submitChange = (event: FormEvent<HTMLFormElement>): void => {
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
  if (list.isError) return <p role="alert" className="text-sm text-destructive">저장한 사인을 불러오지 못했습니다.</p>;
  if (list.data.length === 0) return (
    <div className="grid justify-items-center gap-4 rounded-xl border border-dashed border-border bg-background px-4 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-primary/15 text-primary">
        <PenLine aria-hidden="true" className="size-5" />
      </span>
      <p className="text-sm font-bold">등록된 사인이 없습니다.</p>
      <Button asChild variant="outline"><Link href="/mypage/signature-practice">사인 연습</Link></Button>
    </div>
  );

  return (
    <>
      {representative.isError && <p role="alert" className="mb-3 text-sm text-destructive">대표 사인을 변경하지 못했습니다.</p>}
      <ul className="grid gap-3 sm:grid-cols-2">
        {list.data.map((signature) => {
          const title: string | undefined = signature.title?.trim() || undefined;
          return (
            <li key={signature.id} className="grid content-start gap-2 rounded-xl border border-border p-3">
              <time dateTime={signature.createdAt} className="justify-self-end text-xs text-muted-foreground">
                {dateFormat.format(new Date(signature.createdAt))}
              </time>
              <Dialog>
                <DialogTrigger asChild>
                  <button type="button" aria-label={`${title ?? "사인"} 자세히 보기`}
                    className="grid gap-2 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-ring">
                    <SavedSignatureImage id={signature.id} alt="" />
                    {(title || signature.representative) && (
                      <span className="flex flex-wrap items-center gap-2">
                        {title && <span className="min-w-0 font-semibold wrap-anywhere">{title}</span>}
                        {signature.representative && <RepresentativeSignatureBadge />}
                      </span>
                    )}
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
              {signature.description && <p className="whitespace-pre-wrap wrap-anywhere text-sm">{signature.description}</p>}
              <div className="flex flex-wrap gap-2">
                <Button asChild size="sm" variant="outline">
                  <Link href={`/mypage/signature-practice?signature=${signature.id}`}>따라 그리기</Link>
                </Button>
                {!signature.representative && <Button type="button" size="sm" variant="outline"
                  disabled={representative.isPending} onClick={() => representative.mutate(signature.id)}>대표 사인으로 지정</Button>}
                <Button type="button" size="sm" variant="outline" disabled={representative.isPending}
                  onClick={() => openAction({ kind: "edit", signature })}>수정</Button>
                <Button type="button" size="sm" variant="destructive" disabled={representative.isPending}
                  onClick={() => openAction({ kind: "delete", signature })}>삭제</Button>
              </div>
            </li>
          );
        })}
      </ul>
      <Dialog open={action !== null} onOpenChange={(open) => { if (!open && !change.isPending) setAction(null); }}>
        {action && (
          <DialogContent showCloseButton={false} className="sm:max-w-lg">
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
                <p role="alert" className="text-sm text-destructive">
                  {action.kind === "edit" ? "사인을 수정하지 못했습니다." : "사인을 삭제하지 못했습니다."} 다시 시도해 주세요.
                </p>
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
