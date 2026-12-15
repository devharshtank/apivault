"use client";

import { RequestBuilder } from "@/components/request-builder/request-builder";
import { ResponseInspector } from "@/components/response-viewer/response-inspector";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { useMediaQuery } from "@/hooks/use-media-query";

/** Request builder and response inspector: side by side on desktop, stacked below. */
export function WorkspaceView() {
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  if (!isDesktop) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="flex flex-none flex-col">
          <RequestBuilder />
        </div>
        <div className="min-h-[28rem] flex-1 border-t">
          <ResponseInspector />
        </div>
      </div>
    );
  }

  return (
    <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
      <ResizablePanel id="request" minSize={360}>
        <div className="flex h-full flex-col">
          <RequestBuilder />
        </div>
      </ResizablePanel>
      <ResizableHandle />
      <ResizablePanel id="response" defaultSize="45%" minSize={320} maxSize="70%">
        <ResponseInspector />
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
