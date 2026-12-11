"use client";

import type { ReactElement } from "react";

// Pen strokes for "26.12.11 고마워요 ♡", drawn in a 208 × 34 coordinate space.
const noteStrokes: string = [
  "M4 14 Q5 8 10 9 Q16 11 5 24 L15 23 M26 9 Q18 12 18 20 Q19 26 24 22 Q30 15 19 17",
  "M31 23 l.5 -.5 M38 13 l4 -4 -1 14 M48 13 Q51 6 56 10 Q60 12 49 23 l10 -1",
  "M64 22 l.5 -.5 M71 12 l4 -4 -1 14 M81 12 l4 -4 -1 14",
  "M99 9 l15 -1 -2 10 M105 16 l-1 8 M96 25 l23 -2",
  "M124 9 l10 -1 -1 12 -10 1 Z M140 5 l-2 24 M140 15 l7 -1",
  "M155 8 C148 6 148 16 154 15 C161 14 161 7 155 8 M148 19 l16 -2 M155 19 l-1 7 M162 22 l5 -.5 M169 5 l-2 24",
  "M181 8 C173 6 172 18 180 17 C188 16 189 7 181 8 M176 17 l-1 7 M184 17 l-1 6 M171 25 l21 -2",
  "M199 14 C192 8 190 16 199 22 C210 14 207 7 199 14",
].join(" ");

const drawNote = (canvas: HTMLCanvasElement | null): void => {
  const context: CanvasRenderingContext2D | null | undefined = canvas?.getContext("2d");
  if (!context) return;

  context.clearRect(0, 0, 416, 68);
  context.setTransform(2, 0, 0, 2, 0, 0);
  context.strokeStyle = "#dacaff";
  context.lineWidth = 1.65;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.stroke(new Path2D(noteStrokes));
};

export const SampleSignatureNote = (): ReactElement => (
  <canvas ref={drawNote} width={416} height={68} className="h-auto w-44 max-w-full justify-self-end">
    26.12.11 고마워요 ♡
  </canvas>
);
