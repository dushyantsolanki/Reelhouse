"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Clapperboard,
  HardDrive,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import type { SessionPayload } from "@/lib/types";

const SIDEBAR_STORAGE_KEY = "reelhouse-sidebar-collapsed";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  {
    href: "/admin/movies",
    label: "Movies & Drive",
    icon: Clapperboard,
    exact: false,
  },
  { href: "/admin/users", label: "Users", icon: Users, exact: false },
  {
    href: "/admin/settings",
    label: "Drive & PWA Guide",
    icon: HardDrive,
    exact: false,
  },
];

function getInitialCollapsed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function subscribeCollapsed(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === SIDEBAR_STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener("reelhouse-sidebar-change", callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("reelhouse-sidebar-change", callback);
  };
}

export function AdminShell({
  session,
  pendingCount = 0,
  children,
}: {
  session: SessionPayload;
  pendingCount?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  const isHydrated = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const storedCollapsed = React.useSyncExternalStore(
    subscribeCollapsed,
    getInitialCollapsed,
    () => false
  );

  const collapsed = isHydrated ? storedCollapsed : false;

  const toggleCollapsed = React.useCallback(() => {
    const next = !getInitialCollapsed();
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new Event("reelhouse-sidebar-change"));
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    toast({ title: "Signed out" });
    router.push("/");
    router.refresh();
  };

  const activeLabel =
    NAV_ITEMS.find((i) =>
      i.exact ? pathname === i.href : pathname.startsWith(i.href)
    )?.label || "Dashboard";

  const renderSidebarContent = (isCompact: boolean, isMobile = false) => (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      {/* Sidebar Header */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-zinc-200/80 dark:border-white/[0.08]",
          isCompact ? "justify-center px-2" : "justify-between px-4"
        )}
      >
        {isCompact ? (
          <Link
            href="/admin"
            title="Reelhouse Studio"
            aria-label="Reelhouse Studio"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-500/35 bg-zinc-950 shadow-[0_0_20px_rgba(245,158,11,0.14)] transition-transform duration-200 hover:scale-105"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="12"
                cy="12"
                r="9.25"
                stroke="#f59e0b"
                strokeWidth="1.5"
                strokeOpacity="0.9"
              />
              <path d="M10 8.5L16 12L10 15.5V8.5Z" fill="#fbbf24" />
            </svg>
          </Link>
        ) : (
          <BrandLogo href="/admin" showTag />
        )}

        {isMobile ? (
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.07] dark:hover:text-white cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          !isCompact && (
            <button
              type="button"
              onClick={toggleCollapsed}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="hidden h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.07] dark:hover:text-white md:inline-flex cursor-pointer"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {/* Navigation */}
      <nav
        className={cn(
          "min-h-0 flex-1 overflow-y-auto",
          isCompact ? "space-y-1.5 px-3 py-4" : "space-y-1 px-3 py-4"
        )}
      >
        {!isCompact && (
          <p className="px-3 pb-2 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-zinc-500 dark:text-zinc-500">
            Management
          </p>
        )}

        {NAV_ITEMS.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          const Icon = item.icon;
          const showBadge = item.href === "/admin/users" && pendingCount > 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              title={isCompact ? item.label : undefined}
              aria-label={isCompact ? item.label : undefined}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "group relative flex items-center rounded-lg text-sm font-medium transition-all duration-150",
                isCompact
                  ? "mx-auto h-10 w-10 justify-center"
                  : "h-10 gap-2.5 px-3",
                active
                  ? "border border-amber-500/30 bg-amber-500/12 text-amber-800 shadow-xs dark:border-amber-500/25 dark:bg-amber-500/12 dark:text-amber-300"
                  : "border border-transparent text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0 transition-colors",
                  active
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-zinc-500 group-hover:text-zinc-900 dark:text-zinc-400 dark:group-hover:text-zinc-100"
                )}
              />
              {!isCompact && (
                <span className="flex-1 truncate">{item.label}</span>
              )}
              {showBadge &&
                (isCompact ? (
                  <span
                    className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white dark:ring-zinc-950"
                    aria-label={`${pendingCount} pending requests`}
                  />
                ) : (
                  <span className="rounded-full bg-amber-500 px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-zinc-950">
                    {pendingCount}
                  </span>
                ))}
            </Link>
          );
        })}

        <div className={cn("pt-5", isCompact ? "flex justify-center" : "")}>
          {!isCompact && (
            <p className="px-3 pb-2 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-zinc-500 dark:text-zinc-500">
              Panels
            </p>
          )}
          <Link
            href="/"
            title={isCompact ? "Open User Panel" : undefined}
            aria-label={isCompact ? "Open User Panel" : undefined}
            className={cn(
              "flex items-center rounded-lg border border-zinc-200/90 bg-zinc-50 text-sm font-medium text-zinc-800 transition-colors hover:border-amber-500/40 hover:bg-amber-500/[0.06] hover:text-zinc-950 dark:border-white/[0.09] dark:bg-zinc-900/60 dark:text-zinc-200 dark:hover:border-amber-500/35 dark:hover:bg-amber-500/10 dark:hover:text-white",
              isCompact ? "h-10 w-10 justify-center" : "h-10 justify-between px-3"
            )}
          >
            {!isCompact && <span className="truncate">Open User Panel</span>}
            <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-500 dark:text-zinc-400" />
          </Link>
        </div>
      </nav>

      {/* Footer Profile & Expand Toggle */}
      <div
        className={cn(
          "shrink-0 border-t border-zinc-200/80 dark:border-white/[0.08]",
          isCompact ? "px-2 py-3" : "p-3"
        )}
      >
        {isCompact ? (
          <div className="flex flex-col items-center gap-2">
            <div
              title={`${session.name} (${session.email})`}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/15 text-xs font-semibold text-amber-700 dark:text-amber-300"
            >
              {session.name.charAt(0).toUpperCase()}
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={toggleCollapsed}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="text-zinc-500 hover:text-red-600 dark:text-zinc-400 dark:hover:text-red-400"
            >
              <LogOut className="h-3.5 w-3.5" />
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 rounded-xl border border-zinc-200/80 bg-zinc-50 p-2.5 dark:border-white/[0.07] dark:bg-zinc-900/60">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/15 text-xs font-semibold text-amber-700 dark:text-amber-300">
              {session.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                {session.name}
              </p>
              <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                {session.email}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="text-zinc-500 hover:text-red-600 dark:text-zinc-400 dark:hover:text-red-400"
            >
              <LogOut className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background md:h-screen md:overflow-hidden">
      {/* Desktop / Tablet Sidebar — locked to viewport height, collapsible to 72px icon rail */}
      <aside
        style={{ width: collapsed ? 72 : 256, minWidth: collapsed ? 72 : 256 }}
        className={cn(
          "hidden h-full shrink-0 border-r border-zinc-200/80 bg-white transition-[width,min-width] duration-200 ease-out dark:border-white/[0.08] dark:bg-zinc-950 md:flex md:flex-col",
          collapsed ? "w-18" : "w-64"
        )}
      >
        {renderSidebarContent(collapsed, false)}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-sm animate-modal-backdrop dark:bg-black/75"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-[100dvh] w-64 border-r border-zinc-200 bg-white shadow-2xl dark:border-white/10 dark:bg-zinc-950">
            {renderSidebarContent(false, true)}
          </aside>
        </div>
      )}

      {/* Main Content — independent scroll container on desktop */}
      <div className="flex min-w-0 flex-1 flex-col md:h-screen md:overflow-hidden">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-zinc-200/80 bg-white/85 px-4 backdrop-blur-xl dark:border-white/[0.08] dark:bg-zinc-950/85 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50 text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 md:hidden cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 text-xs">
              <span className="font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Admin Studio
              </span>
              <span className="text-zinc-300 dark:text-zinc-600">/</span>
              <span className="font-semibold text-zinc-900 dark:text-white">
                {activeLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-3 text-xs font-medium text-zinc-800 transition-colors hover:border-amber-500/40 hover:text-amber-700 dark:border-white/10 dark:bg-zinc-900/80 dark:text-zinc-200 dark:hover:border-amber-500/35 dark:hover:text-amber-300"
            >
              User Panel
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 md:overflow-y-auto lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
