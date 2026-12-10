"use client";

import Link from "next/link";
import { Menu } from "lucide-react";

import { EnvironmentSelector } from "@/components/layout/environment-selector";
import { UserMenu } from "@/components/layout/user-menu";
import { IconButton } from "@/components/shared/icon-button";
import { Kbd, KbdGroup } from "@/components/ui/kbd";

export function Header({ onOpenMenu }: { onOpenMenu: () => void }) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-3 px-3 pl-4">
      <IconButton
        label="Open navigation"
        className="text-chrome-foreground hover:bg-white/15 hover:text-chrome-foreground lg:hidden"
        onClick={onOpenMenu}
      >
        <Menu />
      </IconButton>

      <Link href="/" className="font-display text-[26px] leading-none text-chrome-foreground">
        APIVault
      </Link>

      <div className="ml-auto flex items-center gap-3">
        <EnvironmentSelector />
        <span className="hidden items-center gap-1.5 text-xs text-chrome-muted md:flex">
          <KbdGroup>
            <Kbd className="bg-white/15 text-chrome-foreground">⌘</Kbd>
            <Kbd className="bg-white/15 text-chrome-foreground">B</Kbd>
          </KbdGroup>
          Toggle sidebar
        </span>
        <UserMenu />
      </div>
    </header>
  );
}
