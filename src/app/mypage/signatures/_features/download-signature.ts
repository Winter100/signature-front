import { creatorMark, type MemberRole } from "@/app/_features/components/member-nickname";
import { giftCardColors } from "@/app/_features/components/signature-gift-card";
import { signatureHeight, signatureWidth } from "@/app/_features/hooks/use-signature-canvas";

type GiftCardContent = Readonly<{
  recipient: string;
  sender: string;
  senderRole?: MemberRole | null;
  message: string | null;
}>;

const drawCreatorMark = (context: CanvasRenderingContext2D, x: number, y: number): void => {
  const radius: number = creatorMark.size / 2;
  context.save();
  context.translate(x, y);
  context.beginPath();
  context.arc(radius, radius, radius, 0, 2 * Math.PI);
  context.fillStyle = creatorMark.background;
  context.fill();
  context.beginPath();
  context.moveTo(4, 7);
  context.lineTo(6, 9);
  context.lineTo(10, 5);
  context.lineWidth = 1.4;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.strokeStyle = creatorMark.foreground;
  context.stroke();
  context.restore();
};

const encodePng = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise<Blob>((resolve, reject): void => {
    canvas.toBlob((png: Blob | null): void => {
      if (png) resolve(png);
      else reject(new Error("Could not encode the signature PNG"));
    }, "image/png");
  });

export const createSignaturePng = async (image: Blob): Promise<Blob> => {
  const bitmap: ImageBitmap = await createImageBitmap(image);
  try {
    const canvas: HTMLCanvasElement = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context: CanvasRenderingContext2D | null = canvas.getContext("2d");
    if (!context) throw new Error("Could not create a download canvas");

    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0);
    return await encodePng(canvas);
  } finally {
    bitmap.close();
  }
};

const wrapLines = (context: CanvasRenderingContext2D, text: string, width: number): string[] =>
  text.split(/\r\n|\r|\n/).flatMap((paragraph: string): string[] => {
    const lines: string[] = [];
    let line = "";
    for (const character of paragraph) {
      if (line && context.measureText(line + character).width > width) {
        lines.push(line);
        line = "";
      }
      line += character;
    }
    return [...lines, line];
  });

export const createGiftCardPng = async (image: Blob, card: GiftCardContent): Promise<Blob> => {
  const bitmap: ImageBitmap = await createImageBitmap(image);
  try {
    const canvas: HTMLCanvasElement = document.createElement("canvas");
    const context: CanvasRenderingContext2D | null = canvas.getContext("2d");
    if (!context) throw new Error("Could not create a download canvas");

    const padding = 16;
    const lineHeight = 21;
    const width: number = signatureWidth + padding * 2;
    const fontFamily: string = getComputedStyle(document.body).fontFamily;
    const titleFont: string = `bold 16px ${fontFamily}`;
    const messageFont: string = `16px ${fontFamily}`;
    const to: string = `To. ${card.recipient}`;
    const from: string = `From. ${card.sender}`;
    context.font = titleFont;
    const marked: boolean = card.senderRole === "CREATOR";
    const markWidth: number = marked ? creatorMark.size + creatorMark.gap : 0;
    const fromWidth: number = context.measureText(from).width + markWidth;
    const shareRow: boolean = context.measureText(to).width + fromWidth + 16 <= signatureWidth;
    const toLines: string[] = shareRow ? [to] : wrapLines(context, to, signatureWidth);
    const fromLines: string[] = shareRow ? [from] : wrapLines(context, from, signatureWidth - markWidth);
    context.font = messageFont;
    const messageLines: string[] = wrapLines(context, card.message ?? "", signatureWidth);
    const titleHeight: number = (shareRow ? 1 : toLines.length + fromLines.length) * lineHeight;
    const firstDivider: number = padding + titleHeight + 8;
    const imageTop: number = firstDivider + 8;
    const secondDivider: number = imageTop + signatureHeight + 8;
    const height: number = secondDivider + 8 + Math.max(48, messageLines.length * lineHeight) + padding;

    canvas.width = width * 2;
    canvas.height = height * 2;
    context.scale(2, 2);
    context.textBaseline = "top";
    context.beginPath();
    context.roundRect(0.5, 0.5, width - 1, height - 1, 12);
    context.fillStyle = giftCardColors.background;
    context.fill();
    context.strokeStyle = giftCardColors.border;
    context.stroke();

    context.font = titleFont;
    context.fillStyle = giftCardColors.heading;
    toLines.forEach((line: string, index: number): void => {
      context.fillText(line, padding, padding + index * lineHeight);
    });
    const fromX: number = shareRow ? width - padding - fromWidth : padding;
    const fromY: number = shareRow ? padding : padding + toLines.length * lineHeight;
    fromLines.forEach((line: string, index: number): void => {
      const y: number = fromY + index * lineHeight;
      context.fillText(line, fromX, y);
      if (marked && index === fromLines.length - 1) {
        drawCreatorMark(context, fromX + context.measureText(line).width + creatorMark.gap,
          y + (lineHeight - creatorMark.size) / 2);
      }
    });

    context.fillStyle = giftCardColors.border;
    context.fillRect(padding, firstDivider, signatureWidth, 1);
    context.fillRect(padding, secondDivider, signatureWidth, 1);
    context.save();
    context.beginPath();
    context.roundRect(padding, imageTop, signatureWidth, signatureHeight, 8);
    context.clip();
    context.fillStyle = "#fff";
    context.fillRect(padding, imageTop, signatureWidth, signatureHeight);
    const scale: number = Math.min(signatureWidth / bitmap.width, signatureHeight / bitmap.height);
    const imageWidth: number = bitmap.width * scale;
    const imageHeight: number = bitmap.height * scale;
    context.drawImage(bitmap, padding + (signatureWidth - imageWidth) / 2,
      imageTop + (signatureHeight - imageHeight) / 2, imageWidth, imageHeight);
    context.restore();

    context.font = messageFont;
    context.fillStyle = giftCardColors.text;
    messageLines.forEach((line: string, index: number): void => {
      context.fillText(line, padding, secondDivider + 8 + index * lineHeight);
    });
    return await encodePng(canvas);
  } finally {
    bitmap.close();
  }
};

export const downloadPng = (png: Blob, filename: string): void => {
  const url: string = URL.createObjectURL(png);
  const link: HTMLAnchorElement = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout((): void => URL.revokeObjectURL(url), 1_000);
};
