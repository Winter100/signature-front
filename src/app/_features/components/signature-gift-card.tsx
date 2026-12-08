import type { ReactElement, ReactNode } from "react";
import { MemberNickname, type MemberRole } from "./member-nickname";

export const giftCardColors = {
  background: "#faf7ff",
  border: "#ddd3f0",
  text: "#282138",
  heading: "#5b407d",
} as const;

type SignatureGiftCardProps = Readonly<{
  recipient: string;
  sender?: string;
  senderRole?: MemberRole | null;
  message?: string | null;
  children: ReactNode;
  compactMessage?: boolean;
}>;

export const SignatureGiftCard = ({
  recipient, sender, senderRole, message, children, compactMessage = false,
}: SignatureGiftCardProps): ReactElement => (
  <div
    className="mx-auto mt-3 w-full max-w-lg rounded-xl border p-3 sm:p-4"
    style={{ backgroundColor: giftCardColors.background, borderColor: giftCardColors.border, color: giftCardColors.text }}
    aria-live="polite"
  >
    <div
      className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-b pb-2 text-sm font-bold"
      style={{ borderColor: giftCardColors.border, color: giftCardColors.heading }}
    >
      <p className="min-w-0 wrap-anywhere">To. {recipient}</p>
      {sender && <p className="min-w-0 wrap-anywhere">From. <MemberNickname nickname={sender} role={senderRole} /></p>}
    </div>
    <div className="relative mt-2 grid aspect-[640/272] place-items-center overflow-hidden rounded-lg bg-white">
      {children}
    </div>
    <div
      className={`mt-2 border-t pt-2 text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap ${compactMessage ? "h-14 overflow-y-auto" : "min-h-14"}`}
      style={{ borderColor: giftCardColors.border }}
    >
      {message}
    </div>
  </div>
);
