"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { AuthSplash } from "@/components/auth/auth-splash";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-context";

/** Renders its children only for a signed-in user; everyone else goes to /login. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { status, errorMessage, retry, logout } = useAuth();

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  if (status === "authenticated") return <>{children}</>;

  if (status === "error") {
    return (
      <div className="mx-auto flex h-full max-w-md flex-col justify-center gap-4 p-6">
        <h1 className="font-display text-3xl">Can&apos;t reach APIVault</h1>
        <ErrorState message={errorMessage ?? "Something went wrong."} />
        <div className="flex gap-2">
          <Button onClick={retry}>Try again</Button>
          <Button variant="outline" onClick={logout}>
            Sign out
          </Button>
        </div>
      </div>
    );
  }

  return (
    <AuthSplash
      label={status === "unauthenticated" ? "Redirecting to sign in…" : "Restoring your session…"}
    />
  );
}

/** Login and register pages: signed-in users are sent on to the workspace. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { status } = useAuth();

  useEffect(() => {
    if (status === "authenticated") router.replace("/workspace");
  }, [status, router]);

  if (status === "unauthenticated" || status === "error") return <>{children}</>;

  return <AuthSplash label={status === "authenticated" ? "Opening your workspace…" : undefined} />;
}
