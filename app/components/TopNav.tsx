"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useApp } from "@/app/providers/AppContext";
import { SWITCHABLE_USER_IDS, USERS } from "@/app/data/users";
import type { UserId } from "@/app/data/types";
import { Flame } from "lucide-react";
import { Suspense } from "react";

const NAV: Array<{ label: string; href: string; activeMatcher: (path: string, view: string) => boolean }> = [
  { label: "Dashboard", href: "/dashboard", activeMatcher: (p) => p.startsWith("/dashboard") },
  {
    label: "Quotes",
    href: "/credit-queue?view=quotes",
    activeMatcher: (p, v) => p.startsWith("/credit-queue") && v === "quotes",
  },
  {
    label: "Baskets",
    href: "/credit-queue?view=baskets",
    activeMatcher: (p, v) =>
      (p.startsWith("/credit-queue") && (v === "baskets" || v === "")) ||
      p.startsWith("/baskets"),
  },
  { label: "Reports", href: "/reports", activeMatcher: (p) => p.startsWith("/reports") },
  { label: "System Config", href: "/system-config", activeMatcher: (p) => p.startsWith("/system-config") },
];

export function TopNav() {
  return (
    <Suspense fallback={<TopNavShell />}>
      <TopNavInner />
    </Suspense>
  );
}

function TopNavShell() {
  return (
    <header className="bg-[var(--color-crown-blue)] text-white">
      <div className="mx-auto max-w-[1500px] px-6 h-14" />
    </header>
  );
}

function TopNavInner() {
  const { currentUser, switchUser } = useApp();
  const pathname = usePathname() ?? "/";
  const searchParams = useSearchParams();
  const view = searchParams?.get("view") ?? "";

  return (
    <header className="bg-[var(--color-crown-blue)] text-white">
      <div className="mx-auto max-w-[1500px] px-6 h-14 flex items-center gap-6">
        <Link href="/credit-queue?view=baskets" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="h-7 w-7 rounded-full bg-white text-[var(--color-crown-blue)] grid place-items-center">
            <Flame size={16} strokeWidth={2.5} />
          </span>
          <span className="text-[17px]">Fuse</span>
          <span className="text-white/60 text-xs uppercase tracking-[0.2em] ml-2 hidden sm:inline">
            Credit & Risk
          </span>
        </Link>

        <nav className="flex items-center gap-1 ml-2">
          {NAV.map((n) => {
            const isActive = n.activeMatcher(pathname, view);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={[
                  "px-3 py-1.5 rounded-md text-sm transition",
                  isActive
                    ? "bg-white/15 text-white"
                    : "text-white/80 hover:text-white hover:bg-white/10",
                ].join(" ")}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <UserSwitcher currentUser={currentUser} onSwitch={switchUser} />
        </div>
      </div>
    </header>
  );
}

function UserSwitcher({
  currentUser,
  onSwitch,
}: {
  currentUser: UserId;
  onSwitch: (id: UserId) => void;
}) {
  return (
    <div className="flex items-center gap-1 bg-white/10 rounded-md p-1">
      {SWITCHABLE_USER_IDS.map((id) => {
        const u = USERS[id];
        const active = id === currentUser;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSwitch(id)}
            className={[
              "flex items-center gap-2 px-2.5 py-1 rounded text-sm transition",
              active
                ? "bg-white text-[var(--color-crown-blue)]"
                : "text-white/85 hover:bg-white/10",
            ].join(" ")}
            title={`Switch to ${u.name}`}
          >
            <span
              className="h-5 w-5 rounded-full grid place-items-center text-[10px] font-semibold text-white"
              style={{ background: u.color }}
            >
              {u.initials}
            </span>
            <span className="hidden md:inline">{u.name.split(" ")[0]}</span>
          </button>
        );
      })}
    </div>
  );
}
