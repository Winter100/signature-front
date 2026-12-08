export type SignaturePoint = Readonly<{ x: number; y: number }>;
export type SignaturePen = Readonly<{ color: string; width: number; erase?: boolean }>;
export type TimedPoint = SignaturePoint & Readonly<{ time: number }>;
export type RecordedStroke = Readonly<{ pen: SignaturePen; points: readonly TimedPoint[] }>;
export type SignatureRecording = Readonly<{ version: 1; strokes: readonly RecordedStroke[] }>;

export const signatureWidth: number = 640;
export const signatureHeight: number = 272;
export const recordingPointLimit: number = 20_000;
export const recordingTimeLimit: number = 600_000;

export const paintSignature = (
  context: CanvasRenderingContext2D,
  pen: SignaturePen,
  point: SignaturePoint,
  previous?: SignaturePoint,
): void => {
  if (previous?.x === point.x && previous.y === point.y) return;
  context.save();
  context.globalCompositeOperation = pen.erase ? "destination-out" : "source-over";
  context.beginPath();
  if (previous) {
    context.strokeStyle = pen.color;
    context.lineWidth = pen.width;
    context.lineCap = "round";
    context.moveTo(previous.x, previous.y);
    context.lineTo(point.x, point.y);
    context.stroke();
  } else {
    context.fillStyle = pen.color;
    context.arc(point.x, point.y, pen.width / 2, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
};

export const recordingDuration = (recording: SignatureRecording): number =>
  recording.strokes.at(-1)?.points.at(-1)?.time ?? 0;

export const createRecordingRenderer = (
  context: CanvasRenderingContext2D, recording: SignatureRecording,
): ((time: number) => void) => {
  const completed = document.createElement("canvas");
  completed.width = signatureWidth;
  completed.height = signatureHeight;
  const layer: CanvasRenderingContext2D | null = completed.getContext("2d");
  let strokeIndex: number = 0;
  let pointIndex: number = 0;
  let lastTime: number = -1;

  return (time: number): void => {
    if (!layer) return;
    if (time < lastTime) {
      layer.clearRect(0, 0, signatureWidth, signatureHeight);
      strokeIndex = 0;
      pointIndex = 0;
    }
    lastTime = time;
    while (strokeIndex < recording.strokes.length) {
      const stroke: RecordedStroke = recording.strokes[strokeIndex];
      const point: TimedPoint | undefined = stroke.points[pointIndex];
      if (!point) {
        strokeIndex += 1;
        pointIndex = 0;
        continue;
      }
      if (point.time > time) break;
      paintSignature(layer, stroke.pen, point, stroke.points[pointIndex - 1]);
      pointIndex += 1;
    }

    context.clearRect(0, 0, signatureWidth, signatureHeight);
    context.drawImage(completed, 0, 0);
    const stroke: RecordedStroke | undefined = recording.strokes[strokeIndex];
    const point: TimedPoint | undefined = stroke?.points[pointIndex];
    const previous: TimedPoint | undefined = stroke?.points[pointIndex - 1];
    if (stroke && point && previous && time > previous.time) {
      const fraction: number = (time - previous.time) / (point.time - previous.time);
      paintSignature(context, stroke.pen, {
        x: previous.x + (point.x - previous.x) * fraction,
        y: previous.y + (point.y - previous.y) * fraction,
      }, previous);
    }
  };
};
