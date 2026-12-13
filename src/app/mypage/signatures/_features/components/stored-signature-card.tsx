import { Check } from "lucide-react";
import { useCallback, type FormEvent, type ReactElement } from "react";
import type { MemberRole } from "@/app/_features/components/member-nickname";
import { SignatureGiftCard } from "@/app/_features/components/signature-gift-card";
import { signatureHeight, signatureWidth } from "@/app/_features/signature-recording";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

type Creator = Readonly<{ id: number; nickname: string | null; profileImage: string | null; role?: MemberRole | null }>;
export type StoredSignature = Readonly<{
  id: number;
  image: string | null;
  imageKey: string | null;
  description: string | null;
  message: string | null;
  createdAt: string;
  recipientNickname?: string | null;
  creatorNickname?: string | null;
  creator?: Creator | null;
}>;
export type Feedback = Readonly<{ id: number; type: "success" | "error"; message: string }>;

const dateFormat = new Intl.DateTimeFormat("ko-KR", { dateStyle: "long", timeZone: "Asia/Seoul" });
const memoLimit = 255;
const unknownCreator = "크리에이터 정보 없음";
const unknownRecipient = "받는 분 정보 없음";

const StoredSignatureImage = ({ image }: Readonly<{ image: Blob }>): ReactElement => {
  const setImageSource = useCallback((node: HTMLImageElement | null): (() => void) | undefined => {
    if (!node) return;
    const url: string = URL.createObjectURL(image);
    node.src = url;
    return (): void => URL.revokeObjectURL(url);
  }, [image]);

  // The Next.js optimizer cannot access a browser Blob URL.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={setImageSource} alt="선물로 받은 사인" width={signatureWidth} height={signatureHeight}
    className="absolute inset-0 h-full w-full object-contain" />;
};

export const StoredSignatureCard = ({
  signature, png, locked, loadingImage, imageFailed, status, onImageRetry, onDownload, onMemoSave, onMemoChange,
}: Readonly<{
  signature: StoredSignature;
  png: Blob | undefined;
  locked: boolean;
  loadingImage: boolean;
  imageFailed: boolean;
  status: Feedback | null;
  onImageRetry: () => void;
  onDownload: (image: Blob, fullCard: boolean) => void;
  onMemoSave: (event: FormEvent<HTMLFormElement>) => void;
  onMemoChange: () => void;
}>): ReactElement => (
  <li className="min-w-0">
    <Card className="h-full rounded-xl bg-background">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" disabled={locked || !png}
          onClick={() => { if (png) onDownload(png, false); }}>사인 이미지만 내려받기</Button>
        <Button type="button" variant="outline" size="sm" disabled={locked || !png}
          onClick={() => { if (png) onDownload(png, true); }}>선물 카드 내려받기</Button>
        <time dateTime={signature.createdAt} className="ml-auto shrink-0 whitespace-nowrap text-xs text-muted-foreground">
          {dateFormat.format(new Date(signature.createdAt))}
        </time>
      </div>
      <SignatureGiftCard
        recipient={signature.recipientNickname ?? unknownRecipient}
        sender={signature.creatorNickname ?? signature.creator?.nickname ?? unknownCreator}
        senderRole={signature.creator?.role}
        message={signature.message}
      >
        {png ? <StoredSignatureImage image={png} /> : loadingImage ? (
          <Skeleton label="사인 이미지를 불러오는 중입니다." className="absolute inset-0 rounded-none bg-black/10" />
        ) : (
          <div className="grid justify-items-center gap-2 p-3 text-center text-sm">
            <p role={imageFailed ? "alert" : "status"}>
              {imageFailed ? "사인 이미지를 불러오지 못했습니다." : "표시할 사인 이미지가 없습니다."}
            </p>
            {imageFailed && (
              <Button type="button" size="sm" variant="outline" disabled={locked} onClick={onImageRetry}>
                이미지 다시 시도
              </Button>
            )}
          </div>
        )}
      </SignatureGiftCard>
      <form onSubmit={onMemoSave} className="mt-4 space-y-2">
        <Textarea key={signature.description ?? ""} aria-label="내 메모" className="resize-none" name="memo"
          defaultValue={signature.description ?? ""} maxLength={memoLimit}
          onChange={onMemoChange}
          disabled={locked} rows={2} placeholder="이 사인에 대한 소감이나 기억을 남겨 보세요." />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Button type="submit" size="sm" disabled={locked}>메모 저장</Button>
          <span role="status">
            {status?.type === "success" && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                <Check aria-hidden="true" className="size-3.5" />
                {status.message}
              </span>
            )}
          </span>
        </div>
      </form>
      {status?.type === "error" && (
        <p className="mt-2 text-sm text-destructive" role="alert">{status.message}</p>
      )}
    </Card>
  </li>
);
