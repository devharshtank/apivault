"use client";

import Link from "next/link";
import { Menu, UserRound } from "lucide-react";

import { EnvironmentSelector } from "@/components/layout/environment-selector";
import { IconButton } from "@/components/shared/icon-button";
import { Kbd, KbdGroup } from "@/components/ui/kbd";

export function Header({ onOpenMenu }: { onOpenMenu: () => void }) {
  return (
    <header className="flex h-11 shrink-0 items-center gap-3 border-b bg-surface px-3">
      <IconButton label="Open navigation" className="lg:hidden" onClick={onOpenMenu}>
        <Menu />
      </IconButton>

      <Link href="/" className="font-serif text-[22px] leading-none tracking-tight">
        APIVault
      </Link>

      <span className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
        <span aria-hidden className="h-4 w-px bg-border-strong" />
        Personal workspace
      </span>

      <div className="ml-auto flex items-center gap-3">
        <EnvironmentSelector />
        <span className="hidden items-center gap-1 text-xs text-subtle md:flex">
          <KbdGroup>
            <Kbd>⌘</Kbd>
            <Kbd>B</Kbd>
          </KbdGroup>
          Sidebar
        </span>
        <span title="Profile arrives with user accounts">
          <IconButton
            label="Profile (available once accounts are added)"
            disabled
            variant="outline"
            className="rounded-full"
          >
            <UserRound />
          </IconButton>
        </span>
      </div>
    </header>
  );
}
