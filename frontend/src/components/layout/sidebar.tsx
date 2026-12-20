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

const TOP: NavItem[] = [{ label: "Overview", href: "/overview", icon: LayoutDashboard }];

const BOTTOM: NavItem[] = [
  { label: "Request history", href: "/history", icon: History },
  { label: "Environments", href: "/environments", icon: KeyRound },
  { label: "API documentation", icon: BookOpen },
  { label: "Settings", icon: Settings },
];

/** The left half of the cobalt frame. */
export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Primary" className="flex h-full min-h-0 flex-col text-chrome-foreground">
      <ul className="px-2 pt-1">
        {TOP.map((item) => (
          <NavLink key={item.label} item={item} onNavigate={onNavigate} />
        ))}
      </ul>

      <CollectionTree onNavigate={onNavigate} />

      <ul className="border-t border-white/15 px-2 py-2">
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
  const base = "relative flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm";

  if (!item.href) {
    return (
      <li>
        <span
          aria-disabled="true"
          className={cn(base, "cursor-not-allowed text-chrome-muted/60")}
          title="Not available yet"
        >
          <Icon className="size-4" aria-hidden />
          {item.label}
          <span className="ml-auto text-xs">Soon</span>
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
            ? "bg-white/15 font-medium text-chrome-foreground before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-r before:bg-highlight before:content-['']"
            : "text-chrome-muted hover:bg-white/10 hover:text-chrome-foreground",
        )}
      >
        <Icon className="size-4" aria-hidden />
        {item.label}
      </Link>
    </li>
  );
}
