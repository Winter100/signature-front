"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactElement, type ReactNode } from "react";
import { useAuthSession } from "@/app/_features/providers/auth-provider";

type AuthRouteProps = Readonly<{
  access: "guest" | "member" | "creator" | "user" | "admin";
  children: ReactNode;
  loginDestination?: string;
  signedInDestination?: string;
  pending?: ReactElement;
}>;

export const AuthRoute = ({
  access, children, loginDestination = "/login", signedInDestination = "/mypage", pending,
}: AuthRouteProps): ReactElement | null => {
  const router: ReturnType<typeof useRouter> = useRouter();
  const { session } = useAuthSession();
  let destination: string | null = null;
  if (session === null && access !== "guest") destination = loginDestination;
  if (session && (
    access === "guest" ||
    (access === "admin" && session.simpleMember.role !== "ADMIN") ||
    (access === "creator" && session.simpleMember.role !== "CREATOR") ||
    (access === "user" && session.simpleMember.role !== "USER")
  )) {
    destination = signedInDestination;
  }

  useEffect(() => {
    if (destination) router.replace(destination);
  }, [destination, router]);

  if (session === undefined) return pending ?? null;
  if (destination) return null;
  return <>{children}</>;
};
