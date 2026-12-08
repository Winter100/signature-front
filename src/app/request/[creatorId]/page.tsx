import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Suspense, type ReactElement } from "react";
import { RequestSkeleton, RequestTarget } from "./_features/components/request-target";
import { requestDestination } from "@/app/request/_features/request-destination";
import { Button } from "@/components/ui/button";

type CreatorParams = Readonly<{ creatorId: string }>;
type CreatorRequestProps = Readonly<{ params: Promise<CreatorParams> }>;

export const metadata: Metadata = { title: "크리에이터에게 사인 요청하기" };

const Target = async ({ params }: CreatorRequestProps): Promise<ReactElement> => {
  const { creatorId } = await params;
  if (!requestDestination(`/request/${creatorId}`)) notFound();
  return <RequestTarget creatorId={creatorId} />;
};

const CreatorRequestPage = ({ params }: CreatorRequestProps): ReactElement => (
  <>
    <h1 className="mb-5 text-2xl font-display font-normal tracking-tight sm:text-4xl">사인 요청하기</h1>
    <div className="mb-4">
      <Button asChild variant="outline" size="sm" className="rounded-lg border-primary/30 bg-primary/10 text-xs text-primary">
        <Link href="/request">
          <ArrowLeft aria-hidden="true" className="size-4" />
          크리에이터 목록
        </Link>
      </Button>
    </div>
    <Suspense fallback={<RequestSkeleton />}><Target params={params} /></Suspense>
  </>
);

export default CreatorRequestPage;
