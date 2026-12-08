import type { Metadata } from "next";
import { Suspense, type ReactElement } from "react";
import { LoginRoute } from "./login-route";

export const metadata: Metadata = { title: "로그인" };

const LoginPage = (): ReactElement => (
  <Suspense fallback={null}><LoginRoute /></Suspense>
);

export default LoginPage;
