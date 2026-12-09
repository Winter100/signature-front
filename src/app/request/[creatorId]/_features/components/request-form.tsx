"use client";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useRef, useState, type FormEvent, type ReactElement } from "react";

import { activitySummaryQueryKey, memberQueryKey, useAuthSession } from "@/app/_features/providers/auth-provider";
import { useMemberRequest } from "@/app/_features/hooks/member-request";
import { CreatorIdentity } from "@/app/request/_features/components/creator-identity";
import type { DirectoryCreator } from "@/app/request/_features/creator-directory";
import { RequestDetails } from "./request-details";

const recipientMaxLength: number = 15;
const inscriptionMaxLength: number = 30;

type RequestDraft = Readonly<{ recipient: string; inscription: string; message: string }>;
type RequestInput = Readonly<{ nickname: string | null; signInscription: string | null; messageToCreator: string }>;
type RequestFormProps = Readonly<{
  creator: DirectoryCreator;
  onSubmitted: () => Promise<void>;
}>;

const submitError = (error: Error): string => {
  if (isAxiosError(error)) {
    const status: number | undefined = error.response?.status;
    if (status === 403 || status === 404) return "이 크리에이터에게는 현재 사인을 요청할 수 없습니다.";
    if (status === 401) return "로그인이 만료되었습니다. 다시 로그인해 주세요.";
  }
  return "사인 요청을 보내지 못했습니다. 다시 시도해 주세요.";
};

export const RequestForm = ({ creator, onSubmitted }: RequestFormProps): ReactElement => {
  const messageField = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState<RequestDraft>({ recipient: "", inscription: "", message: "" });
  const [messageError, setMessageError] = useState<boolean>(false);
  const { session } = useAuthSession();
  const memberRequest = useMemberRequest();
  const queryClient = useQueryClient();
  const request = useMutation({
    mutationFn: async (data: RequestInput): Promise<void> => {
      await memberRequest<void>({ method: "POST", url: `/api/v1/sign/request/${creator.id}`, data });
    },
    onSuccess: async (): Promise<void> => {
      void queryClient.invalidateQueries({ queryKey: [...memberQueryKey, "sent-sign-requests"] });
      void queryClient.invalidateQueries({ queryKey: activitySummaryQueryKey });
      await onSubmitted();
    },
  });
  const recipient: string = draft.recipient.trim();
  const previewRecipient: string = recipient || session?.simpleMember.nickname || "";
  const inscription: string = draft.inscription.trim();
  const message: string = draft.message.trim();

  const updateDraft = (name: keyof RequestDraft, value: string): void => {
    setDraft((current: RequestDraft) => ({ ...current, [name]: value }));
    if (name === "message" && value.trim()) setMessageError(false);
    if (request.isError) request.reset();
  };

  const submitRequest = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (request.isPending) return;
    if (!message) {
      setMessageError(true);
      messageField.current?.focus();
      return;
    }
    request.mutate({ nickname: recipient || null, signInscription: inscription || null, messageToCreator: message });
  };

  return (
    <form className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" noValidate onSubmit={submitRequest}>
      <Card asChild>
        <section aria-labelledby="request-editor" className="flex flex-col gap-4">
          <h2 id="request-editor" className="text-lg font-display font-normal">요청 작성</h2>
          <div className="rounded-xl bg-muted/70 px-3 py-2.5 text-sm">
            <CreatorIdentity creator={creator} size={36} />
          </div>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                <Label htmlFor="recipient" className="text-sm font-bold">
                  받는 분 이름 <span className="text-xs font-normal text-muted-foreground">(선택)</span>
                </Label>
                <span id="recipient-count" className="text-xs text-muted-foreground tabular-nums">
                  {draft.recipient.length}/{recipientMaxLength}
                </span>
              </div>
              <Input id="recipient" name="recipient" maxLength={recipientMaxLength} disabled={request.isPending}
                aria-describedby="recipient-count"
                value={draft.recipient} onChange={(event) => updateDraft("recipient", event.target.value)}
                className="px-3 py-2.5 text-sm placeholder:text-xs" placeholder="예: 지우" />
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                <Label htmlFor="inscription" className="text-sm font-bold">
                  사인에 넣고 싶은 문구 <span className="text-xs font-normal text-muted-foreground">(선택)</span>
                </Label>
                <span id="inscription-count" className="text-xs text-muted-foreground tabular-nums">
                  {draft.inscription.length}/{inscriptionMaxLength}
                </span>
              </div>
              <Input id="inscription" name="inscription" maxLength={inscriptionMaxLength} disabled={request.isPending}
                aria-describedby="inscription-count"
                value={draft.inscription} onChange={(event) => updateDraft("inscription", event.target.value)}
                className="px-3 py-2.5 text-sm placeholder:text-xs" placeholder="예: 오늘도 좋은 하루 보내요!" />
            </div>
          </div>
          <div className="flex flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
              <Label htmlFor="request-message" className="text-sm font-bold">크리에이터에게 전할 메시지</Label>
              <span aria-hidden="true" className="text-xs text-muted-foreground tabular-nums">{draft.message.length} / 200</span>
            </div>
            <Textarea
              ref={messageField}
              id="request-message"
              name="message"
              required
              aria-invalid={messageError}
              aria-describedby={messageError ? "message-error" : undefined}
              maxLength={200}
              disabled={request.isPending}
              value={draft.message}
              onChange={(event) => updateDraft("message", event.target.value)}
              className="block min-h-20 flex-1 resize-none px-3 py-2.5 text-xs"
              placeholder="사인을 요청하는 이유나 응원의 말을 적어 보세요."
            />
            {messageError && <p id="message-error" role="alert" className="text-xs text-destructive">전하고 싶은 메시지를 입력해 주세요.</p>}
          </div>
        </section>
      </Card>
      <Card asChild>
        <section aria-labelledby="request-preview">
          <h2 id="request-preview" className="text-lg font-display font-normal">요청 미리보기</h2>
          <RequestDetails creatorName={creator.nickname} creatorRole={creator.role} recipient={previewRecipient} inscription={inscription}
            message={message} showEmptyFields />
          <Button type="submit" disabled={request.isPending} className="mt-4 w-full text-sm">
            {request.isPending ? "보내는 중…" : "요청하기"}
          </Button>
          {request.error && <p role="alert" className="mt-3 text-xs text-destructive">{submitError(request.error)}</p>}
        </section>
      </Card>
    </form>
  );
};
