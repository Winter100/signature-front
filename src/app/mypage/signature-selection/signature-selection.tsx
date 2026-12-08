"use client";

import type { ReactElement } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { personalSignaturesPath, usePersonalSignatures } from "@/app/_features/hooks/use-personal-signatures";
import { RepresentativeSignatureBadge, SavedSignatureImage } from "@/app/_features/components/saved-signature";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const dateFormat = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeZone: "Asia/Seoul" });

export const SignatureSelection = (): ReactElement => {
  const { list, queryKey, request } = usePersonalSignatures();
  const queryClient = useQueryClient();
  const representative = useMutation({
    retry: false,
    mutationFn: async (id: number): Promise<void> => {
      await request<void>({ method: "PUT", url: `${personalSignaturesPath}/${id}/representative` });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });

  if (list.isPending) return <p role="status" className="text-sm">저장한 사인을 불러오는 중입니다.</p>;
  if (list.isError) return <p role="alert" className="text-sm text-destructive">저장한 사인을 불러오지 못했습니다.</p>;
  if (list.data.length === 0) return (
    <div className="grid justify-items-start gap-3">
      <p className="text-sm text-muted-foreground">등록된 사인이 없습니다.</p>
      <Button asChild variant="outline"><Link href="/mypage/signature-practice">사인 연습</Link></Button>
    </div>
  );

  return (
    <>
      {representative.isError && <p role="alert" className="mb-3 text-sm text-destructive">대표 사인을 변경하지 못했습니다.</p>}
      <ul className="grid gap-3 sm:grid-cols-2">
        {list.data.map((signature) => {
          const title: string = signature.title ?? `사인 #${signature.id}`;
          return (
            <li key={signature.id} className="grid content-start gap-2 rounded-xl border border-border p-3">
              <Dialog>
                <DialogTrigger asChild>
                  <button type="button" aria-label={`${title} 자세히 보기`}
                    className="grid gap-2 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-ring">
                    <SavedSignatureImage id={signature.id} alt="" />
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="min-w-0 font-semibold wrap-anywhere">{title}</span>
                      {signature.representative && <RepresentativeSignatureBadge />}
                    </span>
                  </button>
                </DialogTrigger>
                <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
                  <DialogTitle className="pr-8 wrap-anywhere">{title}</DialogTitle>
                  <SavedSignatureImage id={signature.id} alt={title} />
                  {signature.representative && <div><RepresentativeSignatureBadge /></div>}
                  <DialogDescription className="whitespace-pre-wrap wrap-anywhere">
                    {signature.description || "등록한 설명이 없습니다."}
                  </DialogDescription>
                </DialogContent>
              </Dialog>
              {signature.description && <p className="whitespace-pre-wrap wrap-anywhere text-sm">{signature.description}</p>}
              <p className="text-sm text-muted-foreground">
                {dateFormat.format(new Date(signature.createdAt))} · {signature.hasRecording ? "경로 저장됨" : "이미지만 저장됨"}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button asChild size="sm" variant="outline">
                  <Link href={`/mypage/signature-practice?signature=${signature.id}`}>따라 그리기</Link>
                </Button>
                {!signature.representative && <Button type="button" size="sm" variant="outline"
                  disabled={representative.isPending} onClick={() => representative.mutate(signature.id)}>대표 사인으로 지정</Button>}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
};
