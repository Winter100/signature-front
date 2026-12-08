"use client";

import { useCallback, useLayoutEffect, useRef, useState, type ReactElement } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { snapshotRecording, useSignatureCanvas } from "@/app/_features/hooks/use-signature-canvas";
import { SignatureTools, useSignatureTools } from "@/app/_features/hooks/use-signature-tools";
import {
  personalSignaturesPath, usePersonalSignatureDetail, usePersonalSignatureImage, usePersonalSignatures,
} from "@/app/_features/hooks/use-personal-signatures";
import { signatureHeight, signatureWidth, type SignatureRecording } from "@/app/_features/signature-recording";
import { uploadSignatureImage } from "@/app/_features/upload-signature-image";
import { Button } from "@/components/ui/button";
import { SignaturePlayback } from "./signature-playback";

type SaveDraft = Readonly<{
  canvas: HTMLCanvasElement;
  title: string;
  description: string;
  representative: boolean;
  recording: SignatureRecording;
}>;

export const SignaturePractice = (): ReactElement => {
  const initialId: string | null = useSearchParams().get("signature");
  const [entry, setEntry] = useState<number>(0);
  useLayoutEffect(() => {
    const reset = (): void => setEntry((previous) => previous + 1);
    const restore = (event: PageTransitionEvent): void => { if (event.persisted) reset(); };
    window.addEventListener("pageshow", restore);
    return () => {
      window.removeEventListener("pageshow", restore);
      // Next.js Activity runs this cleanup when a cached route is hidden.
      reset();
    };
  }, []);
  return <PracticeEditor key={`${initialId ?? ""}:${entry}`} initialId={initialId} />;
};

const PracticeEditor = ({ initialId }: Readonly<{ initialId: string | null }>): ReactElement => {
  const [selected, setSelected] = useState<number | null>(() =>
    initialId && /^\d+$/.test(initialId) && Number.isSafeInteger(Number(initialId)) ? Number(initialId) : null);
  const [error, setError] = useState<string>("");
  const [saved, setSaved] = useState<boolean>(false);
  const [hasInk, setHasInk] = useState<boolean>(false);
  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [representative, setRepresentative] = useState<boolean>(false);
  const [replay, setReplay] = useState<SignatureRecording | null>(null);
  const guideCanvas = useRef<HTMLCanvasElement>(null);
  const replayCanvas = useRef<HTMLCanvasElement>(null);
  const saving = useRef<boolean>(false);
  const tools = useSignatureTools();
  const { queryKey, list, request } = usePersonalSignatures();
  const detail = usePersonalSignatureDetail(selected);
  const guideRecording: SignatureRecording | null | undefined = detail.data?.recording;
  const guideImage = usePersonalSignatureImage(guideRecording === null ? selected : null);
  const queryClient = useQueryClient();
  const drawing = useSignatureCanvas((ink) => {
    setHasInk(ink);
    setError("");
    setSaved(false);
  }, tools.pen, true);
  const attachGuideImage = useCallback((image: HTMLImageElement | null): (() => void) | undefined => {
    if (!image || !guideImage.data) return;
    const url: string = URL.createObjectURL(guideImage.data);
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [guideImage.data]);

  const save = useMutation({
    retry: false,
    mutationFn: async (draft: SaveDraft): Promise<void> => {
      const { canvas, ...metadata } = draft;
      const imageKey: string = await uploadSignatureImage(canvas, request);
      await request<{ id: number }>({
        method: "POST", url: personalSignaturesPath,
        data: { imageKey, ...metadata },
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey });
      setSaved(true);
    },
    onError: () => setError("시그니처를 등록하지 못했습니다. 다시 시도해 주세요."),
    onSettled: () => { saving.current = false; },
  });

  const readRecording = (): SignatureRecording | null => {
    const draft = drawing.recording.current;
    if (!draft?.strokes.length) return null;
    if (draft.overflow) {
      setError("재생 기록은 최대 10분, 20,000개 입력까지 지원합니다. 전체 지우기 후 다시 그려 주세요.");
      return null;
    }
    return snapshotRecording(draft);
  };

  const register = (): void => {
    const canvas: HTMLCanvasElement | null = drawing.canvas.current;
    if (selected !== null || replay || !canvas || drawing.activePointer.current || !drawing.hasSignatureRef.current || saving.current) return;
    const trimmedTitle: string = title.trim();
    if (!trimmedTitle) return;
    const recording: SignatureRecording | null = readRecording();
    if (!recording) return;
    setError("");
    setSaved(false);
    saving.current = true;
    save.mutate({ canvas, title: trimmedTitle, description: description.trim(), representative, recording });
  };

  const download = (): void => {
    const canvas: HTMLCanvasElement | null = drawing.canvas.current;
    if (selected !== null || replay || saving.current || !canvas || drawing.activePointer.current || !drawing.hasSignatureRef.current) return;
    const png: HTMLCanvasElement = document.createElement("canvas");
    png.width = signatureWidth;
    png.height = signatureHeight;
    const context: CanvasRenderingContext2D | null = png.getContext("2d");
    if (!context) return;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, png.width, png.height);
    context.drawImage(canvas, 0, 0);
    const link: HTMLAnchorElement = document.createElement("a");
    link.href = png.toDataURL("image/png");
    link.download = "signletter-signature.png";
    link.click();
  };

  const locked: boolean = save.isPending || replay !== null;
  const saveLocked: boolean = locked || selected !== null;
  return (
    <div className="grid gap-3" aria-busy={save.isPending}>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label htmlFor="practice-signature">따라 그릴 사인</label>
        <select id="practice-signature" value={selected ?? ""} disabled={save.isPending || list.isPending}
          className="max-w-full rounded-md border border-border bg-background p-2"
          onChange={(event) => {
            drawing.clearCanvas();
            setSelected(event.currentTarget.value ? Number(event.currentTarget.value) : null);
            setReplay(null);
          }}>
          <option value="">선택 안 함</option>
          {selected !== null && !list.data?.some(({ id }) => id === selected) &&
            <option value={selected}>사인 #{selected}</option>}
          {list.data?.map(({ id, title: signatureTitle, representative: isRepresentative }) => (
            <option key={id} value={id}>{signatureTitle ?? `사인 #${id}`}{isRepresentative ? " · 대표" : ""}</option>
          ))}
        </select>
      </div>
      {(list.isError || detail.isError || guideImage.isError) &&
        <p role="alert" className="text-sm text-destructive">저장한 사인을 불러오지 못했습니다.</p>}
      {selected !== null && (detail.isPending || (guideRecording === null && guideImage.isPending)) &&
        <p role="status" className="text-sm text-muted-foreground">가이드 사인을 불러오는 중입니다.</p>}
      <SignatureTools tools={tools} disabled={locked} onClear={drawing.clearCanvas} />
      <div className="relative mx-auto w-full max-w-3xl overflow-hidden rounded-xl border border-border bg-white">
        {guideRecording &&
          <canvas ref={guideCanvas} width={signatureWidth} height={signatureHeight} aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-30" hidden={replay !== null} />}
        {guideRecording === null && guideImage.data && replay === null && (
          // The Next.js optimizer cannot access a browser Blob URL.
          // eslint-disable-next-line @next/next/no-img-element
          <img ref={attachGuideImage} alt="따라 그릴 사인" width={signatureWidth} height={signatureHeight}
            className="pointer-events-none absolute inset-0 h-full w-full opacity-30" />
        )}
        <canvas {...drawing.canvasProps} aria-label="사인 연습 영역" inert={locked}
          onPointerDown={(event) => { if (!saving.current && !replay) drawing.canvasProps.onPointerDown?.(event); }}
          onPointerMove={(event) => { if (!saving.current && !replay) drawing.canvasProps.onPointerMove?.(event); }}
          className={`relative block h-auto w-full touch-none text-black ${replay ? "invisible" : ""}`} />
        {replay && <canvas ref={replayCanvas} width={signatureWidth} height={signatureHeight}
          aria-label="내 연습 재생" className="absolute inset-0 h-full w-full" />}
      </div>
      {guideRecording && <div hidden={replay !== null}>
        <SignaturePlayback key={selected} recording={guideRecording} target={guideCanvas} label="따라 그릴 사인 재생" />
      </div>}
      {replay ? (
        <>
          <SignaturePlayback recording={replay} target={replayCanvas} label="내 연습 재생" />
          <Button type="button" variant="outline" className="justify-self-start" onClick={() => setReplay(null)}>
            그리기로 돌아가기
          </Button>
        </>
      ) : (
        <>
          <Button type="button" variant="outline" className="justify-self-start" disabled={!hasInk || save.isPending}
            onClick={() => {
              if (drawing.activePointer.current) return;
              const recording: SignatureRecording | null = readRecording();
              if (recording) {
                setReplay(recording);
              }
            }}>내 연습 재생</Button>
        </>
      )}
      <fieldset disabled={saveLocked} className="grid gap-2 text-sm">
        <label htmlFor="signature-title">제목 (필수)</label>
        <input id="signature-title" value={title} required maxLength={50}
          className="rounded-md border border-border bg-background p-2"
          onChange={(event) => setTitle(event.currentTarget.value)} />
        <label htmlFor="signature-description">설명 (선택)</label>
        <textarea id="signature-description" value={description} maxLength={255} rows={2}
          className="rounded-md border border-border bg-background p-2"
          onChange={(event) => setDescription(event.currentTarget.value)} />
        <label className="flex items-center gap-2"><input type="checkbox" checked={representative}
          onChange={(event) => setRepresentative(event.currentTarget.checked)} />대표 사인으로 등록</label>
      </fieldset>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {saved && <p role="status" className="text-sm">시그니처를 등록했습니다.</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={download} disabled={saveLocked || !hasInk}>PNG로 저장</Button>
        <Button type="button" onClick={register} disabled={saveLocked || !hasInk || !title.trim()}>{save.isPending ? "등록 중" : "시그니처 등록"}</Button>
      </div>
    </div>
  );
};
