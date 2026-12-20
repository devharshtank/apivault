import type { ReactNode } from "react";

import { RequireAuth } from "@/components/auth/route-guards";
import { AppShell } from "@/components/layout/app-shell";

// The shell (and the workspace state inside it) only exists while signed in,
// so signing out discards the draft, the last response and every cached query.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <AppShell>{children}</AppShell>
    </RequireAuth>
  );
}
