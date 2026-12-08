import type { Metadata } from "next";
import type { ReactElement } from "react";
import { AuthForm } from "@/app/_features/components/auth-form";
import { AuthRoute } from "@/app/_features/components/auth-route";

export const metadata: Metadata = { title: "회원가입" };

const SignupPage = (): ReactElement => (
  <AuthRoute access="guest"><AuthForm mode="signup" /></AuthRoute>
);

export default SignupPage;
