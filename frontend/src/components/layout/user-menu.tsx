"use client";

import { Cookie, LogOut } from "lucide-react";
import { toast } from "sonner";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/features/auth/auth-context";
import { GA_ID, setConsent } from "@/lib/analytics";

export function UserMenu() {
  const { user, logout } = useAuth();
  if (!user) return null;

  const initial = user.email.charAt(0).toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Account menu for ${user.email}`}
        className="flex size-8 items-center justify-center rounded-full bg-highlight font-display text-base text-foreground transition-transform hover:scale-105 focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none"
      >
        {initial}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <span className="block text-xs text-subtle">Signed in as</span>
          <span className="mt-0.5 block truncate text-sm text-foreground" title={user.email}>
            {user.email}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {GA_ID ? (
          <DropdownMenuItem onSelect={() => setConsent(null)}>
            <Cookie /> Cookie settings
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem
          onSelect={() => {
            logout();
            toast.info("Signed out.");
          }}
        >
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
