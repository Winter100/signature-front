import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SampleSignatureNote } from "@/app/_features/components/sample-signature-note";
import { Send } from "lucide-react";
import Link from "next/link";
import type { ReactElement } from "react";


const Home = (): ReactElement => (
  <main className="flex-1">
    <section aria-labelledby="hero-title" className="border-b border-border bg-[radial-gradient(ellipse_at_72%_40%,#28203b,transparent_68%)]">
      <div className="mx-auto grid w-[calc(100%-2rem)] max-w-290 items-center gap-8 py-11 md:min-h-139 md:grid-cols-2 md:py-16">
        <div>
          <h1 id="hero-title" className="text-[clamp(2.25rem,4.8vw,4.25rem)] leading-[1.24] font-display font-normal break-keep">
            당신의 사인,<br /><span className="text-primary">누군가의 소장품.</span>
          </h1>
          <p className="mt-5 mb-7 leading-[1.85] break-keep text-muted-foreground">
            직접 그린 사인 한 장을 팬에게 선물하세요.<br className="hidden lg:block" />{" "}
            좋아하는 크리에이터에게 사인을 부탁할 수도 있어요.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Button asChild variant="outline"><Link href="/request">사인 요청하기 <Send aria-hidden="true" /></Link></Button>
          </div>
        </div>
        <figure aria-label="루나의 사인 카드 샘플. 2026년 12월 11일, 고마워요." className="relative isolate grid min-h-[clamp(15rem,61vw,24.375rem)] place-items-center overflow-hidden rounded-[28px] border border-[#454052] bg-[linear-gradient(#ffffff12_1px,transparent_1px),linear-gradient(90deg,#ffffff12_1px,transparent_1px),radial-gradient(ellipse_at_60%_55%,#4a3671,#1d192a_72%)] bg-size-[26px_26px,26px_26px,auto]">
          <div aria-hidden="true" className="absolute h-[55%] w-[70%] translate-x-[9%] translate-y-[12%] rotate-13 rounded-[18px] border border-[#8973b5] bg-[repeating-linear-gradient(130deg,#372950_0_8px,#43315f_8px_9px)] shadow-xl shadow-black/50" />
          <div aria-hidden="true" className="z-10 grid min-h-[62%] w-[74%] -translate-x-[4%] -translate-y-[5%] -rotate-8 grid-rows-[auto_1fr_auto] rounded-[18px] border border-primary/45 bg-linear-[145deg,#333047,#191824_70%] p-[clamp(0.75rem,2.5vw,1.75rem)] text-foreground shadow-xl shadow-black/50">
            <div className="flex justify-between gap-2 text-xs sm:text-sm"><span>To. 언제나 응원해 주는 팬에게</span><span>✦</span></div>
            <div className="place-self-center font-signature text-[clamp(3rem,7vw,6.25rem)] leading-tight font-bold tracking-[-0.09em] text-primary italic text-shadow-[0_0_24px] text-shadow-primary/40">Luna</div>
            <SampleSignatureNote />
          </div>
        </figure>
      </div>
    </section>
    <section aria-labelledby="guide-title" className="mx-auto w-[calc(100%-2rem)] max-w-290 py-10 md:py-14">
      <h2 id="guide-title" className="mb-6 text-2xl font-display font-normal tracking-tight md:text-3xl">사인레터를 즐기는 네 가지 방법</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card asChild className="p-6">
          <article>
            <p className="text-sm font-bold text-primary">크리에이터라면</p>
            <h3 className="my-2 text-xl font-display font-normal break-keep">직접 그린 사인을 선물하세요</h3>
            <p className="leading-relaxed break-keep text-muted-foreground">사인을 그리고 짧은 인사를 더해 보세요. 응원해 준 팬 한 사람에게만 전하는 선물이 됩니다.</p>
          </article>
        </Card>
        <Card asChild className="p-6">
          <article>
            <p className="text-sm font-bold text-primary">팬이라면</p>
            <h3 className="my-2 text-xl font-display font-normal break-keep">좋아하는 사람에게 사인을 부탁하세요</h3>
            <p className="leading-relaxed break-keep text-muted-foreground">사인을 받고 싶은 사람을 정하고, 전하고 싶은 응원을 적어 부탁해 보세요.</p>
          </article>
        </Card>
        <Card asChild className="p-6">
          <article>
            <p className="text-sm font-bold text-primary">사인을 연습하고 싶다면</p>
            <h3 className="my-2 text-xl font-display font-normal break-keep">나만의 사인을 만들어 보세요</h3>
            <p className="leading-relaxed break-keep text-muted-foreground">마이페이지의 사인 연습에서 직접 그린 획을 재생하고, 마음에 드는 사인을 저장할 수 있어요.</p>
          </article>
        </Card>
        <Card asChild className="p-6">
          <article>
            <p className="text-sm font-bold text-primary">받은 사인을 간직하고 싶다면</p>
            <h3 className="my-2 text-xl font-display font-normal break-keep">선물 받은 사인을 다시 만나 보세요</h3>
            <p className="leading-relaxed break-keep text-muted-foreground">마이페이지에서 받은 사인을 찾아보고, 사인 이미지나 선물 카드를 내려받을 수 있어요.</p>
          </article>
        </Card>
      </div>
    </section>
  </main>
);

export default Home;
