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

  // The paper plane sits inside the cobalt frame; its rounded top-left corner
  // is the only large radius in the interface.
  const main = (
    <main className="flex h-full min-w-0 flex-col overflow-hidden bg-surface text-foreground [--ring:var(--primary)] max-lg:rounded-t-[14px] lg:rounded-tl-[14px]">
      {children}
    </main>
  );

  return (
    <WorkspaceProvider>
      <div className="flex h-full flex-col bg-chrome text-chrome-foreground [--ring:var(--highlight)]">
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
              <ResizableHandle className="w-1 bg-transparent transition-colors hover:bg-white/25 focus-visible:bg-highlight focus-visible:ring-0" />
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
            className="w-[min(20rem,85vw)] gap-0 border-0 bg-chrome p-0 text-chrome-foreground [--ring:var(--highlight)]"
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
