import type { Metadata } from "next";

import { WorkspaceView } from "@/components/request-builder/workspace-view";

export const metadata: Metadata = { title: "Workspace · APIVault" };

export default function WorkspacePage() {
  return <WorkspaceView />;
}
