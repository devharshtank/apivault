"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  History,
  KeyRound,
  LayoutDashboard,
  Settings,
  type LucideIcon,
} from "lucide-react";

import { CollectionTree } from "@/components/collections/collection-tree";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href?: string;
  icon: LucideIcon;
}

const TOP: NavItem[] = [{ label: "Overview", href: "/", icon: LayoutDashboard }];

const BOTTOM: NavItem[] = [
  { label: "Request History", href: "/history", icon: History },
  { label: "Environments", href: "/environments", icon: KeyRound },
  { label: "API Documentation", icon: BookOpen },
  { label: "Settings", icon: Settings },
];

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Primary" className="flex h-full min-h-0 flex-col bg-background">
      <ul className="px-1.5 pt-2">
        {TOP.map((item) => (
          <NavLink key={item.label} item={item} onNavigate={onNavigate} />
        ))}
      </ul>

      <CollectionTree onNavigate={onNavigate} />

      <ul className="border-t border-border px-1.5 py-2">
        {BOTTOM.map((item) => (
          <NavLink key={item.label} item={item} onNavigate={onNavigate} />
        ))}
      </ul>
    </nav>
  );
}

function NavLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const pathname = usePathname();
  const Icon = item.icon;
  const base = "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm";

  if (!item.href) {
    return (
      <li>
        <span
          aria-disabled="true"
          className={cn(base, "cursor-not-allowed text-subtle")}
          title="Not available yet"
        >
          <Icon className="size-4" aria-hidden />
          {item.label}
          <span className="ml-auto font-mono text-[9px] tracking-wider uppercase">Soon</span>
        </span>
      </li>
    );
  }

  const active = pathname === item.href;
  return (
    <li>
      <Link
        href={item.href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={cn(
          base,
          "transition-colors",
          active
            ? "bg-primary-soft font-medium text-foreground"
            : "text-muted-foreground hover:bg-surface-muted hover:text-foreground",
        )}
      >
        <Icon className="size-4" aria-hidden />
        {item.label}
      </Link>
    </li>
  );
}
