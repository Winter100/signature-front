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
  recording, target, label,
}: Readonly<{
  recording: SignatureRecording;
  target: RefObject<HTMLCanvasElement | null>;
  label: string;
}>): ReactElement => {
  const [playing, setPlaying] = useState<boolean>(true);
  const [rate, setRate] = useState<number>(1);
  const [time, setTime] = useState<number>(0);
  const position = useRef<number>(0);
  const render = useRef<((time: number) => void) | null>(null);
  const duration: number = Math.ceil(recordingDuration(recording));

  useEffect(() => {
    const context: CanvasRenderingContext2D | null | undefined = target.current?.getContext("2d");
    if (!context) return;
    render.current = createRecordingRenderer(context, recording);
    render.current(position.current);
  }, [recording, target]);

  useEffect(() => {
    if (!playing) return;
    const start: number = performance.now();
    const offset: number = position.current;
    let frame: number;
    const advance = (now: number): void => {
      const next: number = Math.min(duration, offset + Math.max(0, now - start) * rate);
      position.current = next;
      render.current?.(next);
      setTime(next);
      if (next < duration) frame = requestAnimationFrame(advance);
      else setPlaying(false);
    };
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [duration, playing, rate, recording, target]);

  const seek = (next: number): void => {
    position.current = next;
    setTime(next);
    render.current?.(next);
  };

  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2 rounded-xl border border-border p-2.5">
      <Button type="button" size="sm" variant="outline" onClick={() => {
        if (playing) {
          setPlaying(false);
          return;
        }
        if (position.current >= duration) seek(0);
        setPlaying(true);
      }}>{playing ? "일시정지" : time >= duration ? "다시 재생" : "재생"}</Button>
      <input type="range" aria-label={`${label} 위치`} min={0} max={duration || 1} step={1}
        value={duration === 0 && !playing ? 1 : Math.floor(time)} disabled={duration === 0} className="min-w-24 flex-1 accent-primary"
        onChange={(event) => { setPlaying(false); seek(event.currentTarget.valueAsNumber); }} />
      <output className="whitespace-nowrap text-sm tabular-nums">{formatTime(time)} / {formatTime(duration)}</output>
      <select aria-label={`${label} 배속`} value={rate} className="rounded-md border border-border bg-background p-1 text-sm"
        onChange={(event) => setRate(Number(event.currentTarget.value))}>
        {rates.map((speed) => <option key={speed} value={speed}>{speed}×</option>)}
      </select>
    </div>
  );
};
