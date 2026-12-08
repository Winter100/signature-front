import type { ReactElement, ReactNode } from "react";

const RequestLayout = ({ children }: Readonly<{ children: ReactNode }>): ReactElement => (
  <main className="mx-auto w-[calc(100%-2rem)] max-w-290 flex-1 py-10 sm:py-14">
    {children}
  </main>
);

export default RequestLayout;
