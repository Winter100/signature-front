"use client";

import { useId, useState, type ReactElement, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { SignaturePen } from "../signature-recording";

export const useSignatureTools = () => {
  const [penWidth, setPenWidth] = useState<number>(5);
  const [eraserWidth, setEraserWidth] = useState<number>(12);
  const [color, setColor] = useState<string>("#000000");
  const [erase, setErase] = useState<boolean>(false);
  const pen: SignaturePen = { color, width: erase ? eraserWidth : penWidth, erase };
  return { pen, setPenWidth, setEraserWidth, setColor, setErase };
};

type DrawingTools = ReturnType<typeof useSignatureTools>;

export const SignatureTools = ({
  tools, disabled, onClear, allowEraser = true, children,
}: Readonly<{
  tools: DrawingTools;
  disabled: boolean;
  onClear?: () => void;
  allowEraser?: boolean;
  children?: ReactNode;
}>): ReactElement => {
  const widthId: string = useId();
  const colorId: string = useId();
  const { pen, setErase, setColor, setEraserWidth, setPenWidth } = tools;
  return (
    <fieldset disabled={disabled} className="mt-3 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-border bg-background p-2.5 sm:px-3">
      {allowEraser && (
        <div role="group" aria-label="그리기 도구" className="flex gap-2">
          <Button type="button" size="sm" variant={pen.erase ? "outline" : "default"}
            aria-pressed={!pen.erase} onClick={() => setErase(false)}>펜</Button>
          <Button type="button" size="sm" variant={pen.erase ? "default" : "outline"}
            aria-pressed={Boolean(pen.erase)} onClick={() => setErase(true)}>지우개</Button>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Label htmlFor={widthId}>{pen.erase ? "지우개 굵기" : "펜 굵기"}</Label>
        <input id={widthId} type="range" min={1} max={20} value={pen.width}
          onChange={(event) => (pen.erase ? setEraserWidth : setPenWidth)(event.currentTarget.valueAsNumber)}
          className="w-24 accent-primary sm:w-32" />
        <output htmlFor={widthId} className="min-w-10 text-sm text-muted-foreground tabular-nums">{pen.width}px</output>
      </div>
      <div className="flex items-center gap-2">
        <Label htmlFor={colorId}>펜 색상</Label>
        <input id={colorId} type="color" value={pen.color} disabled={pen.erase}
          onChange={(event) => setColor(event.currentTarget.value)}
          className="size-8 cursor-pointer rounded-md border border-border bg-card p-0.5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50" />
      </div>
      {(onClear || children) && (
        <div role="group" aria-label="사인 편집" className="flex flex-wrap gap-2 lg:ml-auto">
          {onClear && <Button type="button" size="sm" variant="outline" onClick={onClear}>전체 지우기</Button>}
          {children}
        </div>
      )}
    </fieldset>
  );
};
