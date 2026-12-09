import type { ReactElement } from "react";
import { cn } from "cn";

type SkeletonProps = Readonly<{ className: string; label?: string }>;

export const Skeleton = ({ className, label }: SkeletonProps): ReactElement => (
  <span
    data-slot="skeleton"
    role={label ? "status" : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : true}
    className={cn("block rounded bg-muted-foreground/15 motion-safe:animate-pulse", className)}
  />
);
