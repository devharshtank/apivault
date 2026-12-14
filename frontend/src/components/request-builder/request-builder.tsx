"use client";

import { useState } from "react";

import { AuthPanel } from "@/components/request-builder/auth-panel";
import { BodyEditor } from "@/components/request-builder/body-editor";
import { KeyValueEditor } from "@/components/request-builder/key-value-editor";
import { RequestToolbar } from "@/components/request-builder/request-toolbar";
import { VariableHints } from "@/components/request-builder/variable-hints";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { hasBody, rowsToMap } from "@/features/requests/draft";
import { useWorkspace } from "@/features/requests/workspace-context";

type TabId = "params" | "headers" | "body" | "auth";

function Count({ value }: { value: number | string }) {
  return (
    <span className="rounded-full bg-primary-soft px-1.5 text-[11px] leading-4 tabular-nums text-primary-hover">
      {value}
    </span>
  );
}

export function RequestBuilder() {
  const { draft, patchDraft } = useWorkspace();
  const [tab, setTab] = useState<TabId>("params");

  const paramCount = Object.keys(rowsToMap(draft.params)).length;
  const headerCount = Object.keys(rowsToMap(draft.headers)).length;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
      <div className="flex items-baseline gap-3">
        <h1 className="min-w-0 truncate font-display text-3xl leading-none">
          {draft.name || "New request"}
        </h1>
        <span className="shrink-0 text-sm text-subtle">
          {draft.savedId !== null ? "Saved" : "Not saved yet"}
        </span>
      </div>
      <RequestToolbar />
      <VariableHints draft={draft} />

      <Tabs
        value={tab}
        onValueChange={(next) => setTab(next as TabId)}
        aria-label="Request configuration"
        className="min-h-0 flex-1 gap-3"
      >
        <TabsList variant="line" className="h-9 w-full justify-start border-b">
          <TabsTrigger value="params" className="flex-none px-3 data-active:text-foreground after:bg-primary">
            Params {paramCount > 0 ? <Count value={paramCount} /> : null}
          </TabsTrigger>
          <TabsTrigger value="headers" className="flex-none px-3 data-active:text-foreground after:bg-primary">
            Headers {headerCount > 0 ? <Count value={headerCount} /> : null}
          </TabsTrigger>
          <TabsTrigger value="body" className="flex-none px-3 data-active:text-foreground after:bg-primary">
            Body {hasBody(draft) ? <Count value="•" /> : null}
          </TabsTrigger>
          <TabsTrigger value="auth" className="flex-none px-3 data-active:text-foreground after:bg-primary">
            Auth
          </TabsTrigger>
        </TabsList>

        <TabsContent value="params">
          <KeyValueEditor
            rows={draft.params}
            onChange={(params) => patchDraft({ params })}
            noun="parameter"
            keyPlaceholder="Query parameter"
            valuePlaceholder="Value"
          />
        </TabsContent>
        <TabsContent value="headers">
          <KeyValueEditor
            rows={draft.headers}
            onChange={(headers) => patchDraft({ headers })}
            noun="header"
            keyPlaceholder="Header name"
            valuePlaceholder="Value"
          />
        </TabsContent>
        <TabsContent value="body" className="min-h-72">
          <BodyEditor
            mode={draft.bodyMode}
            onModeChange={(bodyMode) => patchDraft({ bodyMode })}
            value={draft.bodyText}
            onChange={(bodyText) => patchDraft({ bodyText })}
            formRows={draft.formRows}
            onFormRowsChange={(formRows) => patchDraft({ formRows })}
          />
        </TabsContent>
        <TabsContent value="auth">
          <AuthPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
