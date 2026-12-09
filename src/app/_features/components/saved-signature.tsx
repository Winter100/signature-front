"use client";

import { useCallback, type ReactElement } from "react";
import { usePersonalSignatureImage } from "@/app/_features/hooks/use-personal-signatures";
import { signatureHeight, signatureWidth } from "@/app/_features/signature-recording";
import { Skeleton } from "@/components/ui/skeleton";

export const SavedSignatureListSkeleton = ({ label }: Readonly<{ label: string }>): ReactElement => (
  <div role="status" aria-label={label} className="grid gap-3 sm:grid-cols-2">
    {[1, 2].map((item: number) => (
      <div key={item} className="space-y-2 rounded-xl border border-border p-3">
        <Skeleton className="aspect-[40/17] w-full rounded-lg" />
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-3 w-20" />
      </div>
    ))}
  </div>
);

export const SavedSignatureImage = ({ id, alt }: Readonly<{ id: number; alt: string }>): ReactElement => {
  const image = usePersonalSignatureImage(id);
  const attachImage = useCallback((node: HTMLImageElement | null): (() => void) | undefined => {
    if (!node || !image.data) return;
    const url: string = URL.createObjectURL(image.data);
    node.src = url;
    return () => URL.revokeObjectURL(url);
  }, [image.data]);

  if (image.isError) return <span className="block text-sm text-destructive">이미지를 불러오지 못했습니다.</span>;
  if (!image.data) {
    return <Skeleton label="사인 이미지를 불러오는 중입니다." className="aspect-[40/17] w-full rounded-lg" />;
  }

  // The Next.js optimizer cannot access a browser Blob URL.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={attachImage} alt={alt} width={signatureWidth} height={signatureHeight}
    className="block h-auto w-full rounded-lg border border-border bg-white" />;
};

export const RepresentativeSignatureBadge = (): ReactElement => (
  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">대표사인</span>
);
