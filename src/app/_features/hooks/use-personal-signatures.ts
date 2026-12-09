"use client";

import { useQuery } from "@tanstack/react-query";
import { memberQueryKey, useAuthSession } from "@/app/_features/providers/auth-provider";
import { useMemberRequest } from "./member-request";
import type { SignatureRecording } from "../signature-recording";

export type PersonalSignature = Readonly<{
  id: number;
  title: string | null;
  description: string | null;
  createdAt: string;
  representative: boolean;
  hasRecording: boolean;
}>;
type SignatureDetail = Readonly<{
  id: number;
  title: string | null;
  description: string | null;
  recording: SignatureRecording | null;
}>;

export const personalSignaturesPath: string = "/api/v1/me/signatures";
export const signatureTitleMaxLength: number = 20;
export const signatureDescriptionMaxLength: number = 100;
type MemberRequest = ReturnType<typeof useMemberRequest>;

export const loadSignatureBitmap = async (
  request: MemberRequest, id: number, signal?: AbortSignal,
): Promise<ImageBitmap> => {
  const { data } = await request<Blob>({
    method: "GET", url: `${personalSignaturesPath}/${id}/image`, responseType: "blob", signal,
  });
  return createImageBitmap(data);
};

export const usePersonalSignatures = () => {
  const { session } = useAuthSession();
  const request: MemberRequest = useMemberRequest();
  const queryKey = [...memberQueryKey, "personal-signatures", session?.simpleMember.id] as const;
  const list = useQuery({
    queryKey, enabled: Boolean(session), staleTime: Infinity, gcTime: Infinity,
    queryFn: async ({ signal }): Promise<readonly PersonalSignature[]> =>
      (await request<readonly PersonalSignature[]>({ method: "GET", url: personalSignaturesPath, signal })).data,
  });
  return { queryKey, list, request };
};

export const usePersonalSignatureDetail = (id: number | null) => {
  const { session } = useAuthSession();
  const request: MemberRequest = useMemberRequest();
  return useQuery({
    queryKey: [...memberQueryKey, "personal-signatures", session?.simpleMember.id, id],
    enabled: Boolean(session) && id !== null, staleTime: Infinity, gcTime: Infinity,
    queryFn: async ({ signal }): Promise<SignatureDetail> =>
      (await request<SignatureDetail>({ method: "GET", url: `${personalSignaturesPath}/${id}`, signal })).data,
  });
};

export const usePersonalSignatureImage = (id: number | null) => {
  const { session } = useAuthSession();
  const request: MemberRequest = useMemberRequest();
  return useQuery({
    queryKey: [...memberQueryKey, "personal-signatures", session?.simpleMember.id, id, "image"],
    enabled: Boolean(session) && id !== null, staleTime: Infinity, gcTime: Infinity,
    queryFn: async ({ signal }): Promise<Blob> =>
      (await request<Blob>({ method: "GET", url: `${personalSignaturesPath}/${id}/image`, responseType: "blob", signal })).data,
  });
};
