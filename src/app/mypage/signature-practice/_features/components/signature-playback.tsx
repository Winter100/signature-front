"use client";

import { useEffect, useRef, useState, type ReactElement, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { createRecordingRenderer, recordingDuration, type SignatureRecording } from "@/app/_features/signature-recording";

const rates: readonly number[] = [0.5, 1, 1.5, 2];
const formatTime = (ms: number): string => {
  const tenths: number = Math.floor(ms / 100);
  const seconds: number = Math.floor(tenths / 10);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}.${tenths % 10}`;
};

export const SignaturePlayback = ({
  recording, target, label, playing, showStill = false, disabled = false, onPlayingChange, onClear,
}: Readonly<{
  recording: SignatureRecording;
  target: RefObject<HTMLCanvasElement | null>;
  label: string;
  playing: boolean;
  showStill?: boolean;
  disabled?: boolean;
  onPlayingChange: (playing: boolean) => void;
  onClear: () => void;
}>): ReactElement => {
  const [rate, setRate] = useState<number>(1);
  const [time, setTime] = useState<number>(0);
  const position = useRef<number>(0);
  const render = useRef<((time: number) => void) | null>(null);
  const duration: number = Math.ceil(recordingDuration(recording));

  useEffect(() => {
    const context: CanvasRenderingContext2D | null | undefined = target.current?.getContext("2d");
    if (!context) return;
    render.current = createRecordingRenderer(context, recording);
    render.current(showStill ? duration : position.current);
  }, [duration, recording, showStill, target]);

  useEffect(() => {
    if (!playing || showStill || disabled) return;
    const start: number = performance.now();
    const offset: number = position.current;
    let frame: number;
    const advance = (now: number): void => {
      const next: number = Math.min(duration, offset + Math.max(0, now - start) * rate);
      position.current = next;
      render.current?.(next);
      setTime(next);
      if (next < duration) frame = requestAnimationFrame(advance);
      else onPlayingChange(false);
    };
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [disabled, duration, onPlayingChange, playing, rate, recording, showStill]);

  const seek = (next: number): void => {
    position.current = next;
    setTime(next);
    render.current?.(next);
  };

  return (
    <fieldset disabled={showStill || disabled}
      className="flex min-w-0 flex-wrap items-center gap-2 disabled:opacity-60">
      <Button type="button" variant="outline" className="rounded-lg" onClick={() => {
        if (playing) {
          onPlayingChange(false);
          return;
        }
        if (position.current >= duration) seek(0);
        onPlayingChange(true);
      }}>{playing ? "정지" : "재생"}</Button>
      <Button type="button" variant="outline" className="rounded-lg" disabled={playing} onClick={onClear}>지우기</Button>
      <input type="range" aria-label={`${label} 위치`} min={0} max={duration || 1} step={1}
        value={duration === 0 && !playing ? 1 : Math.floor(time)} disabled={playing || duration === 0}
        className="min-w-24 flex-1 accent-primary disabled:opacity-60"
        onChange={(event) => seek(event.currentTarget.valueAsNumber)} />
      <output className="whitespace-nowrap text-sm tabular-nums">{formatTime(time)} / {formatTime(duration)}</output>
      <select aria-label={`${label} 배속`} value={rate} disabled={playing}
        className="rounded-md border border-border bg-background p-1 text-sm disabled:opacity-60"
        onChange={(event) => setRate(Number(event.currentTarget.value))}>
        {rates.map((speed) => <option key={speed} value={speed}>{speed}×</option>)}
      </select>
    </fieldset>
  );
};
