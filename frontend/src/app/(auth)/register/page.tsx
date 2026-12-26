import type { Metadata } from "next";

import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Create account",
  description:
    "Create a PUSHAN account to build and send API requests, save them to collections and reuse them with environment variables.",
};

export default function RegisterPage() {
  return <AuthForm mode="register" />;
}
