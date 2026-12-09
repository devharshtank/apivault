"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePanelRef } from "react-resizable-panels";

import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { WorkspaceProvider } from "@/features/requests/workspace-context";
import { useMediaQuery } from "@/hooks/use-media-query";

const DESKTOP_QUERY = "(min-width: 1024px)";

export function AppShell({ children }: { children: ReactNode }) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const sidebarRef = usePanelRef();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Cmd/Ctrl+B toggles the sidebar: collapses the panel on desktop, opens the drawer below it.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "b") return;
      event.preventDefault();
      if (!isDesktop) {
        setDrawerOpen((open) => !open);
        return;
      }
      const panel = sidebarRef.current;
      if (!panel) return;
      if (panel.isCollapsed()) panel.expand();
      else panel.collapse();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDesktop, sidebarRef]);

  const main = (
    <main className="flex h-full min-w-0 flex-col overflow-hidden bg-surface">{children}</main>
  );

  return (
    <WorkspaceProvider>
      <div className="flex h-full flex-col">
        <Header onOpenMenu={() => setDrawerOpen(true)} />

        <div className="min-h-0 flex-1">
          {isDesktop ? (
            <ResizablePanelGroup orientation="horizontal">
              <ResizablePanel
                id="sidebar"
                panelRef={sidebarRef}
                defaultSize={272}
                minSize={220}
                maxSize={420}
                collapsible
                collapsedSize={0}
                groupResizeBehavior="preserve-pixel-size"
              >
                <Sidebar />
              </ResizablePanel>
              <ResizableHandle />
              <ResizablePanel id="main" minSize={480}>
                {main}
              </ResizablePanel>
            </ResizablePanelGroup>
          ) : (
            main
          )}
        </div>

        <Sheet open={!isDesktop && drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetContent
            side="left"
            className="w-[min(20rem,85vw)] gap-0 p-0"
            showCloseButton={false}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              (event.currentTarget as HTMLElement).focus();
            }}
          >
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <SheetDescription className="sr-only">
              Collections, history and environments
            </SheetDescription>
            <Sidebar onNavigate={() => setDrawerOpen(false)} />
          </SheetContent>
        </Sheet>
      </div>
    </WorkspaceProvider>
  );
}
