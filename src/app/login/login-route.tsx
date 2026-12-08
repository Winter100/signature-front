"use client";

import { useSearchParams } from "next/navigation";
import type { ReactElement } from "react";
import { AuthForm } from "@/app/_features/components/auth-form";
import { AuthRoute } from "@/app/_features/components/auth-route";
import { requestDestination } from "@/app/request/_features/request-destination";

export const LoginRoute = (): ReactElement => {
  const next: string | null = requestDestination(useSearchParams().get("next"));
  return (
    <AuthRoute access="guest" signedInDestination={next ?? "/mypage"}>
      <AuthForm mode="login" />
    </AuthRoute>
  );
};
