import Image from "next/image";
import Link from "next/link";
import type { ReactElement } from "react";
import { SignatureGiftCard } from "@/app/_features/components/signature-gift-card";
import { signatureHeight, signatureWidth } from "@/app/_features/signature-recording";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { ReceivedRequest } from "@/app/mypage/received-requests/_features/data/received-requests";

export const GiftConfirmationDialog = ({ confirmation, creator, recipient, locked, transmitting, alreadyProcessed, errorMessage, receivedRequestsPath, onClose, onCancel, onConfirm, onReturn }: Readonly<{
  confirmation: Readonly<{ signature: string; message: string | null }> | null;
  creator: ReceivedRequest["creator"];
  recipient: string;
  locked: boolean;
  transmitting: boolean;
  alreadyProcessed: boolean;
  errorMessage: string | null;
  receivedRequestsPath: string;
  onClose: () => void;
  onCancel: () => void;
  onConfirm: () => void;
  onReturn: () => void;
}>): ReactElement => (
  <Dialog open={confirmation !== null} onOpenChange={(open) => {
    if (!open) onClose();
  }}>
    <DialogContent aria-busy={locked} showCloseButton={false}
      className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
      <DialogTitle>이대로 사인을 선물할까요?</DialogTitle>
      <DialogDescription>확인을 누르면 아래 사인 카드가 팬에게 전달됩니다.</DialogDescription>
      {confirmation && (
        <SignatureGiftCard recipient={recipient} sender={creator.nickname}
          senderRole={creator.role} message={confirmation.message}>
          <Image src={confirmation.signature} alt="선물할 사인" width={signatureWidth} height={signatureHeight}
            unoptimized className="absolute inset-0 h-full w-full bg-white object-contain" />
        </SignatureGiftCard>
      )}
      {errorMessage !== null && (
        <div className="mt-3 space-y-2">
          <p role="alert" className="text-sm text-destructive">
            {errorMessage}
          </p>
          {alreadyProcessed && (
            (locked ? <span aria-disabled="true">받은 요청 목록</span> : <Link
              href={receivedRequestsPath}
              className="text-sm font-bold text-primary hover:underline"
              onClick={onReturn}
            >
              받은 요청 목록
            </Link>)
          )}
        </div>
      )}
      {!alreadyProcessed && (
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={locked} onClick={onCancel}>
            취소
          </Button>
          <Button type="button" disabled={locked} onClick={onConfirm}>
            {transmitting ? "선물 보내는 중…" : "확인"}
          </Button>
        </div>
      )}
    </DialogContent>
  </Dialog>
);
