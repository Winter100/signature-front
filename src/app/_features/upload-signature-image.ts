import type { useMemberRequest } from "@/app/_features/hooks/member-request";
import { isAxiosError } from "axios";

type IssuedUpload = Readonly<{ key: string; uploadUrl: string; headers: Record<string, string> }>;

const encodePng = (canvas: HTMLCanvasElement): Promise<Blob | null> =>
  new Promise((resolve) => canvas.toBlob(resolve, "image/png"));

const preparePng = async (canvas: HTMLCanvasElement): Promise<Blob> => {
  const image: Blob | null = await encodePng(canvas);
  if (!image || image.size === 0) throw new Error("사인 이미지를 만들 수 없습니다.");
  if (image.size <= 256 * 1024) return image;

  const reduced = document.createElement("canvas");
  reduced.width = Math.max(1, Math.round(canvas.width * 0.8));
  reduced.height = Math.max(1, Math.round(canvas.height * 0.8));
  const context = reduced.getContext("2d");
  if (!context) return image;

  context.drawImage(canvas, 0, 0, reduced.width, reduced.height);
  const smaller: Blob | null = await encodePng(reduced);
  return smaller && smaller.size > 0 && smaller.size < image.size ? smaller : image;
};

export const uploadSignatureImage = async (
  canvas: HTMLCanvasElement,
  memberRequest: ReturnType<typeof useMemberRequest>,
): Promise<string> => {
  const image: Blob = await preparePng(canvas);
  if (image.size > 5 * 1024 * 1024 || image.type !== "image/png") {
    throw new Error("PNG 사인 이미지는 5MB 이내여야 합니다.");
  }

  try {
    const { data } = await memberRequest<IssuedUpload>({
      method: "POST",
      url: "/api/v1/storage/uploads",
      data: { purpose: "SIGNATURE", contentType: image.type, contentLength: image.size },
    });
    const upload: Response = await fetch(data.uploadUrl, {
      method: "PUT",
      headers: data.headers,
      body: image,
      credentials: "omit",
      signal: AbortSignal.timeout(60_000),
    });
    if (!upload.ok) throw new Error("R2 upload failed");

    await memberRequest<{ key: string }>({
      method: "POST",
      url: `/api/v1/storage/uploads/${data.key}/complete`,
    });
    return data.key;
  } catch (error: unknown) {
    if (isAxiosError(error) && error.response?.status === 503) {
      throw new Error("사인 이미지 저장소를 사용할 수 없습니다. 잠시 후 다시 시도해 주세요.");
    }
    throw new Error("사인 이미지를 업로드하지 못했습니다. 다시 시도해 주세요.");
  }
};
