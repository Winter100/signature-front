'use client';

import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { useSearchParams } from 'next/navigation';
import { activitySummaryQueryKey } from '@/app/_features/providers/auth-provider';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  snapshotRecording,
  useSignatureCanvas,
} from '@/app/_features/hooks/use-signature-canvas';
import {
  SignatureTools,
  useSignatureTools,
} from '@/app/_features/hooks/use-signature-tools';
import {
  personalSignaturesPath,
  usePersonalSignatureDetail,
  usePersonalSignatureImage,
  usePersonalSignatures,
  signatureTitleMaxLength,
  signatureDescriptionMaxLength,
} from '@/app/_features/hooks/use-personal-signatures';
import {
  signatureHeight,
  signatureWidth,
  type SignatureRecording,
} from '@/app/_features/signature-recording';
import { uploadSignatureImage } from '@/app/_features/upload-signature-image';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { PracticeSaveDialog } from './practice-save-dialog';
import { SignaturePlayback } from './signature-playback';

type SaveDraft = Readonly<{
  canvas: HTMLCanvasElement;
  title: string | null;
  description: string;
  representative: boolean;
  recording: SignatureRecording;
}>;
type SavePreview = Readonly<{
  draft: Omit<SaveDraft, 'representative'>;
  image: string;
}>;

export const SignaturePractice = (): ReactElement => {
  const initialId: string | null = useSearchParams().get('signature');
  const [entry, setEntry] = useState<number>(0);
  useLayoutEffect(() => {
    const reset = (): void => setEntry((previous) => previous + 1);
    const restore = (event: PageTransitionEvent): void => {
      if (event.persisted) reset();
    };
    window.addEventListener('pageshow', restore);
    return () => {
      window.removeEventListener('pageshow', restore);
      // Next.js Activity runs this cleanup when a cached route is hidden.
      reset();
    };
  }, []);
  return (
    <PracticeEditor key={`${initialId ?? ''}:${entry}`} initialId={initialId} />
  );
};

const PracticeEditor = ({
  initialId,
}: Readonly<{ initialId: string | null }>): ReactElement => {
  const [selected, setSelected] = useState<number | null>(() =>
    initialId &&
    /^\d+$/.test(initialId) &&
    Number.isSafeInteger(Number(initialId))
      ? Number(initialId)
      : null,
  );
  const [error, setError] = useState<string>('');
  const [saved, setSaved] = useState<boolean>(false);
  const [hasInk, setHasInk] = useState<boolean>(false);
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [preview, setPreview] = useState<SavePreview | null>(null);
  const [representative, setRepresentative] = useState<boolean>(false);
  const [replay, setReplay] = useState<SignatureRecording | null>(null);
  const [replaying, setReplaying] = useState<boolean>(false);
  const [guideRequested, setGuideRequested] = useState<boolean>(true);
  const guideCanvas = useRef<HTMLCanvasElement>(null);
  const replayCanvas = useRef<HTMLCanvasElement>(null);
  const saving = useRef<boolean>(false);
  const registerButton = useRef<HTMLButtonElement>(null);
  const tools = useSignatureTools();
  const { queryKey, list, request } = usePersonalSignatures();
  const detail = usePersonalSignatureDetail(selected);
  const guideRecording: SignatureRecording | null | undefined =
    detail.data?.recording;
  const guideImage = usePersonalSignatureImage(
    guideRecording === null ? selected : null,
  );
  const queryClient = useQueryClient();
  const onDraw = useCallback((ink: boolean): void => {
    setHasInk(ink);
    setReplay(null);
    setError('');
    setSaved(false);
  }, []);
  const drawing = useSignatureCanvas(onDraw, tools.pen, true);
  const clearPractice: () => void = drawing.clearCanvas;
  const attachGuideImage = useCallback(
    (image: HTMLImageElement | null): (() => void) | undefined => {
      if (!image || !guideImage.data) return;
      const url: string = URL.createObjectURL(guideImage.data);
      image.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [guideImage.data],
  );

  const save = useMutation({
    retry: false,
    mutationFn: async (draft: SaveDraft): Promise<void> => {
      const { canvas, ...metadata } = draft;
      const imageKey: string = await uploadSignatureImage(canvas, request);
      await request<{ id: number }>({
        method: 'POST',
        url: personalSignaturesPath,
        data: { imageKey, ...metadata },
      });
    },
    onSuccess: async () => {
      void queryClient.invalidateQueries({ queryKey: activitySummaryQueryKey });
      await queryClient.invalidateQueries({ queryKey });
      setPreview(null);
      setSaved(true);
    },
    onSettled: () => {
      saving.current = false;
    },
  });

  const guidePlaying: boolean =
    Boolean(guideRecording) &&
    guideRequested &&
    !replaying &&
    !save.isPending &&
    !preview;
  const playing: boolean = replaying || guidePlaying;
  const locked: boolean = save.isPending || playing || preview !== null;

  const selectGuide = (id: number | null): void => {
    setSelected(id);
    setGuideRequested(id !== null);
  };

  const readRecording = (): SignatureRecording | null => {
    const draft = drawing.recording.current;
    if (!draft?.strokes.length) return null;
    if (draft.overflow) {
      setError(
        '재생 기록은 최대 10분, 20,000개 입력까지 지원합니다. 연습의 지우기 버튼을 누른 후 다시 그려 주세요.',
      );
      return null;
    }
    return snapshotRecording(draft);
  };

  const prepareRegistration = (): void => {
    const canvas: HTMLCanvasElement | null = drawing.canvas.current;
    if (
      locked ||
      !canvas ||
      drawing.activePointer.current ||
      !drawing.hasSignatureRef.current ||
      saving.current
    )
      return;
    const recording: SignatureRecording | null = readRecording();
    if (!recording) return;
    const snapshot = document.createElement('canvas');
    snapshot.width = signatureWidth;
    snapshot.height = signatureHeight;
    const context = snapshot.getContext('2d');
    if (!context) {
      setError('저장 미리보기를 만들지 못했습니다. 다시 시도해 주세요.');
      return;
    }
    context.drawImage(canvas, 0, 0);
    setError('');
    setSaved(false);
    setRepresentative(false);
    save.reset();
    setPreview({
      draft: {
        canvas: snapshot,
        title: title.trim() || null,
        description: description.trim(),
        recording,
      },
      image: snapshot.toDataURL('image/png'),
    });
  };

  const closePreview = (): void => {
    if (!save.isPending && !saving.current) setPreview(null);
  };

  const confirmRegistration = (): void => {
    if (!preview || save.isPending || saving.current) return;
    saving.current = true;
    save.mutate({ ...preview.draft, representative });
  };

  const download = (): void => {
    const canvas: HTMLCanvasElement | null = drawing.canvas.current;
    if (
      locked ||
      saving.current ||
      !canvas ||
      drawing.activePointer.current ||
      !drawing.hasSignatureRef.current
    )
      return;
    const png: HTMLCanvasElement = document.createElement('canvas');
    png.width = signatureWidth;
    png.height = signatureHeight;
    const context: CanvasRenderingContext2D | null = png.getContext('2d');
    if (!context) return;
    context.fillStyle = '#fff';
    context.fillRect(0, 0, png.width, png.height);
    context.drawImage(canvas, 0, 0);
    const link: HTMLAnchorElement = document.createElement('a');
    link.href = png.toDataURL('image/png');
    link.download = 'signletter-signature.png';
    link.click();
  };

  const playPractice = (): void => {
    if (locked || drawing.activePointer.current || saving.current) return;
    const recording: SignatureRecording | null = readRecording();
    if (recording) {
      setReplay(recording);
      setReplaying(true);
    }
  };

  return (
    <div className='grid grid-cols-1 gap-3' aria-busy={save.isPending}>
      {(list.isError || detail.isError || guideImage.isError) && (
        <p role='alert' className='text-sm text-destructive'>
          저장한 사인을 불러오지 못했습니다.
        </p>
      )}
      {selected !== null &&
        (detail.isPending ||
          (guideRecording === null && guideImage.isPending)) && (
          <Skeleton
            label='가이드 사인을 불러오는 중입니다.'
            className='h-4 w-40 max-w-full'
          />
        )}
      <div className={playing ? 'opacity-70' : undefined}>
        <SignatureTools tools={tools} disabled={locked} allowEraser={false} />
      </div>
      <div className='relative mx-auto w-full max-w-3xl overflow-hidden rounded-xl border border-border bg-white'>
        {guideRecording && (
          <canvas
            ref={guideCanvas}
            width={signatureWidth}
            height={signatureHeight}
            aria-hidden='true'
            className='pointer-events-none absolute inset-0 h-full w-full opacity-30'
          />
        )}
        {guideRecording === null && guideImage.data && (
          // The Next.js optimizer cannot access a browser Blob URL.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={attachGuideImage}
            alt='따라 그릴 사인'
            width={signatureWidth}
            height={signatureHeight}
            className='pointer-events-none absolute inset-0 h-full w-full opacity-30'
          />
        )}
        <canvas
          {...drawing.canvasProps}
          aria-label='사인 연습 영역'
          inert={locked}
          onPointerDown={(event) => {
            if (!saving.current && !locked)
              drawing.canvasProps.onPointerDown?.(event);
          }}
          onPointerMove={(event) => {
            if (!saving.current && !locked)
              drawing.canvasProps.onPointerMove?.(event);
          }}
          className={`relative block h-auto w-full touch-none text-black ${playing ? 'invisible' : ''}`}
        />
        {replay && (
          <canvas
            ref={replayCanvas}
            width={signatureWidth}
            height={signatureHeight}
            aria-label='연습 재생'
            className='pointer-events-none absolute inset-0 h-full w-full'
            hidden={!replaying}
          />
        )}
      </div>
      <div
        role='group'
        aria-label='연습'
        className='space-y-2 rounded-xl border border-border p-2.5'
      >
        <p className='text-sm font-semibold'>연습</p>
        {replay ? (
          <SignaturePlayback
            recording={replay}
            target={replayCanvas}
            playing={replaying}
            label='연습'
            disabled={save.isPending || guidePlaying || preview !== null}
            onPlayingChange={setReplaying}
            onClear={clearPractice}
          />
        ) : (
          <div className='flex flex-wrap gap-2'>
            <Button
              type='button'
              variant='outline'
              className='rounded-lg'
              disabled={!hasInk || locked}
              onClick={playPractice}
            >
              재생
            </Button>
            <Button
              type='button'
              variant='outline'
              className='rounded-lg'
              disabled={!hasInk || locked}
              onClick={clearPractice}
            >
              지우기
            </Button>
          </div>
        )}
      </div>
      <div
        role='group'
        aria-label='따라 그릴 사인'
        className='space-y-2 rounded-xl border border-border p-2.5'
      >
        <div className='flex items-center justify-between gap-2 text-sm'>
          <label
            htmlFor='practice-signature'
            className='shrink-0 font-semibold'
          >
            따라 그릴 사인
          </label>
          <select
            id='practice-signature'
            value={selected ?? ''}
            disabled={locked || list.isPending}
            className='min-w-0 max-w-[65%] rounded-md border border-border bg-background p-2 disabled:cursor-not-allowed disabled:opacity-60'
            onChange={(event) =>
              selectGuide(
                event.currentTarget.value
                  ? Number(event.currentTarget.value)
                  : null,
              )
            }
          >
            <option value=''>선택 안 함</option>
            {selected !== null &&
              !list.data?.some(({ id }) => id === selected) && (
                <option value={selected}>사인 #{selected}</option>
              )}
            {list.data?.map(
              ({
                id,
                title: signatureTitle,
                representative: isRepresentative,
              }) => (
                <option key={id} value={id}>
                  {signatureTitle ?? `사인 #${id}`}
                  {isRepresentative ? ' · 대표' : ''}
                </option>
              ),
            )}
          </select>
        </div>
        {guideRecording ? (
          <SignaturePlayback
            key={selected}
            recording={guideRecording}
            target={guideCanvas}
            playing={guidePlaying}
            label='따라 그릴 사인'
            showStill={replaying}
            disabled={save.isPending || preview !== null}
            onPlayingChange={setGuideRequested}
            onClear={() => selectGuide(null)}
          />
        ) : (
          <div className='flex flex-wrap gap-2'>
            <Button
              type='button'
              variant='outline'
              className='rounded-lg'
              disabled
            >
              재생
            </Button>
            <Button
              type='button'
              variant='outline'
              className='rounded-lg'
              disabled={selected === null || locked}
              onClick={() => selectGuide(null)}
            >
              지우기
            </Button>
          </div>
        )}
      </div>
      <fieldset
        disabled={locked}
        className={`grid gap-2 text-sm ${playing ? 'opacity-60' : ''}`}
      >
        <div className='flex items-baseline justify-between gap-2'>
          <label htmlFor='signature-title'>제목 (선택)</label>
          <span
            id='signature-title-count'
            className='text-xs text-muted-foreground tabular-nums'
          >
            {title.length}/{signatureTitleMaxLength}
          </span>
        </div>
        <input
          id='signature-title'
          value={title}
          maxLength={signatureTitleMaxLength}
          aria-describedby='signature-title-count'
          className='rounded-md border border-border bg-background p-2'
          onChange={(event) => setTitle(event.currentTarget.value)}
        />
        <div className='flex items-baseline justify-between gap-2'>
          <label htmlFor='signature-description'>설명 (선택)</label>
          <span
            id='signature-description-count'
            className='text-xs text-muted-foreground tabular-nums'
          >
            {description.length}/{signatureDescriptionMaxLength}
          </span>
        </div>
        <textarea
          id='signature-description'
          value={description}
          maxLength={signatureDescriptionMaxLength}
          rows={2}
          aria-describedby='signature-description-count'
          className='resize-none rounded-md border border-border bg-background p-2'
          onChange={(event) => setDescription(event.currentTarget.value)}
        />
      </fieldset>
      {error && (
        <p role='alert' className='text-sm text-destructive'>
          {error}
        </p>
      )}
      {saved && (
        <p role='status' className='text-sm'>
          사인을 등록했습니다.
        </p>
      )}
      <div className='flex flex-wrap justify-end gap-2'>
        <Button
          type='button'
          variant='outline'
          onClick={download}
          disabled={locked || !hasInk}
        >
          PNG로 저장
        </Button>
        <Button
          ref={registerButton}
          type='button'
          onClick={prepareRegistration}
          disabled={locked || !hasInk}
        >
          사인 등록
        </Button>
      </div>
      <PracticeSaveDialog
        preview={preview}
        representative={representative}
        pending={save.isPending}
        failed={save.isError}
        registerButton={registerButton}
        setRepresentative={setRepresentative}
        closePreview={closePreview}
        confirmRegistration={confirmRegistration}
      />
    </div>
  );
};
