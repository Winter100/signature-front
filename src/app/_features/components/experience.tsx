import type { ReactElement, ReactNode } from "react";

type ExperienceProps = Readonly<{ title: string; description: string; children: ReactNode }>;

export const Experience = ({ title, description, children }: ExperienceProps): ReactElement => (
  <main className="mx-auto w-[calc(100%-2rem)] max-w-290 flex-1 py-10 sm:py-14">
    <div className="mb-7">
      <p className="mb-3 text-sm font-bold text-primary">체험용</p>
      <h1 className="text-3xl font-display font-normal tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-4 leading-relaxed break-keep text-muted-foreground">{description} 실제로 전송되지 않습니다.</p>
    </div>
    {children}
  </main>
);
