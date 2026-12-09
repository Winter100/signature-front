"use client";

import { useCallback, useRef, type ComponentPropsWithRef, type PointerEvent, type RefObject } from "react";
import {
  paintSignature, recordingPointLimit, recordingTimeLimit, signatureHeight, signatureWidth,
  type SignaturePen, type SignaturePoint, type SignatureRecording, type TimedPoint,
} from "../signature-recording";

export { signatureHeight, signatureWidth };

type Stroke = Readonly<{ pointerId: number; point: SignaturePoint; pen: SignaturePen }>;
type RecordingDraft = {
  lastInput: number;
  count: number;
  overflow: boolean;
  strokes: { pen: SignaturePen; points: TimedPoint[] }[];
};
type SignatureCanvas = Readonly<{
  canvas: RefObject<HTMLCanvasElement | null>;
  canvasProps: ComponentPropsWithRef<"canvas">;
  hasSignatureRef: RefObject<boolean>;
  activePointer: RefObject<Stroke | null>;
  markSignature: () => void;
  clearCanvas: () => void;
  recording: RefObject<RecordingDraft | null>;
}>;

const emptyRecording = (): RecordingDraft => ({ lastInput: 0, count: 0, overflow: false, strokes: [] });
const strokePauseMs: number = 180;
const maxInputGapMs: number = 150;

const pointFromEvent = (event: PointerEvent<HTMLCanvasElement>): SignaturePoint => {
  const bounds: DOMRect = event.currentTarget.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(signatureWidth, (event.clientX - bounds.left) * signatureWidth / bounds.width)),
    y: Math.max(0, Math.min(signatureHeight, (event.clientY - bounds.top) * signatureHeight / bounds.height)),
  };
};

export const snapshotRecording = (draft: RecordingDraft): SignatureRecording => ({
  version: 1,
  strokes: draft.strokes.map(({ pen, points }) => ({ pen, points: [...points] })),
});

export const useSignatureCanvas = (
  onDraw: (hasSignature: boolean) => void, pen?: SignaturePen, record: boolean = false,
): SignatureCanvas => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stroke = useRef<Stroke | null>(null);
  const hasSignatureRef = useRef<boolean>(false);
  const recording = useRef<RecordingDraft | null>(record ? emptyRecording() : null);

  const recordPoint = (point: SignaturePoint, timeStamp: number, newPen?: SignaturePen, release = false): void => {
    const draft: RecordingDraft | null = recording.current;
    if (!draft || draft.overflow) return;
    const previous: TimedPoint | undefined = draft.strokes.at(-1)?.points.at(-1);
    const elapsed: number = Math.min(maxInputGapMs, Math.max(0, Math.round(timeStamp - draft.lastInput)));
    if (release && elapsed === 0) return;
    const time: number = previous ? previous.time + (newPen ? strokePauseMs : elapsed) : 0;
    if (draft.count >= recordingPointLimit || time > recordingTimeLimit) {
      draft.overflow = true;
      return;
    }
    if (newPen) draft.strokes.push({ pen: newPen, points: [] });
    draft.strokes.at(-1)?.points.push({ ...point, time });
    draft.lastInput = timeStamp;
    draft.count += 1;
  };

  const markSignature = (): void => {
    hasSignatureRef.current = true;
    onDraw(true);
  };

  const startStroke = (event: PointerEvent<HTMLCanvasElement>): void => {
    if (stroke.current || event.button !== 0) return;
    const context: CanvasRenderingContext2D | null = event.currentTarget.getContext("2d");
    if (!context) return;

    const point: SignaturePoint = pointFromEvent(event);
    event.currentTarget.setPointerCapture(event.pointerId);
    const activePen: SignaturePen = pen ?? { color: getComputedStyle(context.canvas).color, width: 5 };
    stroke.current = { pointerId: event.pointerId, point, pen: activePen };
    paintSignature(context, activePen, point);
    recordPoint(point, event.timeStamp, activePen);
    if (!activePen.erase) markSignature();
  };

  const drawStroke = (event: PointerEvent<HTMLCanvasElement>): void => {
    const active: Stroke | null = stroke.current;
    if (active?.pointerId !== event.pointerId) return;
    const context: CanvasRenderingContext2D | null = event.currentTarget.getContext("2d");
    if (!context) return;

    const next: SignaturePoint = pointFromEvent(event);
    paintSignature(context, active.pen, next, active.point);
    recordPoint(next, event.timeStamp);
    stroke.current = { ...active, point: next };
  };

  const endStroke = (event: PointerEvent<HTMLCanvasElement>): void => {
    const active: Stroke | null = stroke.current;
    if (active?.pointerId !== event.pointerId) return;
    recordPoint(active.point, event.timeStamp, undefined, true);
    stroke.current = null;

    if (active.pen.erase && hasSignatureRef.current) {
      const context: CanvasRenderingContext2D | null = event.currentTarget.getContext("2d");
      const pixels: Uint8ClampedArray | undefined = context?.getImageData(0, 0, signatureWidth, signatureHeight).data;
      if (pixels) hasSignatureRef.current = pixels.some((value, index) => index % 4 === 3 && value !== 0);
      onDraw(hasSignatureRef.current);
    }
  };

  const clearCanvas = useCallback((): void => {
    canvas.current?.getContext("2d")?.clearRect(0, 0, signatureWidth, signatureHeight);
    stroke.current = null;
    hasSignatureRef.current = false;
    if (recording.current) recording.current = emptyRecording();
    onDraw(false);
  }, [onDraw]);

  const canvasProps: ComponentPropsWithRef<"canvas"> = {
    ref: canvas,
    width: signatureWidth,
    height: signatureHeight,
    onPointerDown: startStroke,
    onPointerMove: drawStroke,
    onPointerUp: endStroke,
    onPointerCancel: endStroke,
    onLostPointerCapture: endStroke,
  };

  return { canvas, canvasProps, hasSignatureRef, activePointer: stroke, markSignature, clearCanvas, recording };
};
