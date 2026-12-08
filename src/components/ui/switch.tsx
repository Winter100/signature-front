"use client";

import type { ComponentProps, ReactElement } from "react";
import { cn } from "cn";
import { Switch as SwitchPrimitive } from "radix-ui";

export const Switch = ({
  className,
  ...props
}: ComponentProps<typeof SwitchPrimitive.Root>): ReactElement => (
  <SwitchPrimitive.Root
    data-slot="switch"
    className={cn(
      "inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-border bg-muted p-0.5 transition-colors disabled:opacity-50 data-[state=checked]:border-transparent data-[state=checked]:bg-primary",
      className,
    )}
    {...props}
  >
    <SwitchPrimitive.Thumb
      data-slot="switch-thumb"
      className="pointer-events-none block size-[18px] rounded-full bg-muted-foreground transition-transform data-[state=checked]:translate-x-5 data-[state=checked]:bg-primary-foreground"
    />
  </SwitchPrimitive.Root>
);
