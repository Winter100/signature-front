import type { useMemberRequest } from "@/app/_features/hooks/member-request";

type CompletedUpload = Readonly<{ key: string; expiresAt: string }>;
type IssuedUpload = CompletedUpload & Readonly<{
  uploadUrl: string;
  headers: Record<string, string>;
}>;

export const uploadImage = async (
  image: Blob,
  purpose: "SIGNATURE" | "PROFILE" | "PLATFORM_MARK",
  memberRequest: ReturnType<typeof useMemberRequest>,
): Promise<CompletedUpload> => {
  const { data } = await memberRequest<IssuedUpload>({
    method: "POST",
    url: "/api/v1/storage/uploads",
    data: { purpose, contentType: image.type, contentLength: image.size },
  });
  const upload: Response = await fetch(data.uploadUrl, {
    method: "PUT",
    headers: data.headers,
    body: image,
    credentials: "omit",
    signal: AbortSignal.timeout(60_000),
  });
  if (!upload.ok) {
    throw new Error(`이미지 저장소에 파일을 전송하지 못했습니다 (HTTP ${upload.status}).`);
  }

  await memberRequest<{ key: string }>({
    method: "POST",
    url: `/api/v1/storage/uploads/${data.key}/complete`,
  });
  return { key: data.key, expiresAt: data.expiresAt };
};
