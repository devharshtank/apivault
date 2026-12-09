import type { Metadata } from "next";

import { EnvironmentManager } from "@/components/environments/environment-manager";

export const metadata: Metadata = { title: "Environments · APIVault" };

export default function EnvironmentsPage() {
  return <EnvironmentManager />;
}
