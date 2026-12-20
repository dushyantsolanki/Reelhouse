"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bookmark,
  Compass,
  LogOut,
  Menu,
  ShieldCheck,
  User as UserIcon,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/logo";
import { InstallAppButton } from "@/components/pwa/pwa-provider";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import type { SessionPayload } from "@/lib/types";

export function UserNavbar({ session }: { session: SessionPayload | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [scrolled, setScrolled] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const overHero = pathname === "/" && !scrolled;

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      toast({ title: "Signed out", variant: "default" });
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const navItems = [
    { href: "/", label: "Browse", icon: Compass },
    { href: "/watchlist", label: "Watchlist", icon: Bookmark },
  ];

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 transition-all duration-300",
        !overHero
          ? "border-b border-zinc-200/90 bg-white/88 backdrop-blur-xl dark:border-white/[0.07] dark:bg-zinc-950/90"
          : "bg-gradient-to-b from-black/80 via-black/40 to-transparent"
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <BrandLogo onDark={overHero} />
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    overHero
                      ? active
                        ? "bg-white/15 text-white"
                        : "text-zinc-200 hover:bg-white/10 hover:text-white"
                      : active
                      ? "bg-zinc-100 text-zinc-950 dark:bg-white/[0.09] dark:text-white"
                      : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-white"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
            {session?.role === "admin" && (
              <Link
                href="/admin"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors",
                  overHero
                    ? "border-sky-400/30 bg-amber-500/20 text-sky-200 hover:bg-amber-500/30"
                    : "border-amber-500/30 bg-amber-500/12 text-amber-800 hover:bg-amber-500/20 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20"
                )}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin Panel
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle
            onDark={overHero}
            className={
              overHero
                ? "border-white/25 bg-black/40 text-white hover:bg-white/15 dark:border-white/20"
                : undefined
            }
          />
          <InstallAppButton
            compact
            className={cn(
              "hidden sm:inline-flex",
              overHero &&
                "border-white/20 bg-black/35 text-white hover:bg-white/15 hover:border-white/35"
            )}
          />

          {session ? (
            <div className="hidden md:flex items-center gap-2">
              <div
                className={cn(
                  "flex items-center gap-2 rounded-md border px-2.5 py-1.5",
                  overHero
                    ? "border-white/15 bg-black/40 text-zinc-100"
                    : "border-zinc-200 bg-zinc-50 text-zinc-900 dark:border-white/10 dark:bg-zinc-900/75 dark:text-zinc-200"
                )}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500/25 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                  {session.name.charAt(0).toUpperCase()}
                </span>
                <span className="max-w-[120px] truncate text-xs font-medium">
                  {session.name}
                </span>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={handleLogout}
                disabled={signingOut}
                title="Sign out"
                aria-label="Sign out"
                className={overHero ? "text-zinc-200 hover:bg-white/15 hover:text-white" : undefined}
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2">
              <Link
                href="/login"
                className={buttonVariants({
                  variant: "ghost",
                  size: "sm",
                  className: overHero
                    ? "text-zinc-100 hover:bg-white/15 hover:text-white"
                    : undefined,
                })}
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className={buttonVariants({ variant: "default", size: "sm" })}
              >
                Join free
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className={cn(
              "inline-flex h-9 w-9 items-center justify-center rounded-md border md:hidden cursor-pointer",
              overHero
                ? "border-white/20 bg-black/40 text-white"
                : "border-zinc-200 bg-zinc-50 text-zinc-900 dark:border-white/10 dark:bg-zinc-900/75 dark:text-zinc-200"
            )}
            aria-label="Toggle menu"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-b border-zinc-200 bg-white/98 px-4 pb-5 pt-3 backdrop-blur-xl dark:border-white/[0.08] dark:bg-zinc-950/98 md:hidden">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-zinc-900 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/[0.06]"
                >
                  <Icon className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
                  {item.label}
                </Link>
              );
            })}
            {session?.role === "admin" && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-amber-600 hover:bg-amber-500/10 dark:text-amber-300"
              >
                <ShieldCheck className="h-4 w-4" />
                Admin Panel
              </Link>
            )}
            <div className="my-2 h-px bg-zinc-200 dark:bg-white/[0.07]" />
            <div className="flex items-center gap-2">
              <InstallAppButton className="flex-1 justify-center" />
              <ThemeToggle showLabel />
            </div>
            {session ? (
              <div className="mt-2 flex items-center justify-between rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-white/10 dark:bg-zinc-900/75">
                <div className="flex items-center gap-2 text-xs text-zinc-900 dark:text-zinc-200">
                  <UserIcon className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
                  <span className="truncate">{session.email}</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  disabled={signingOut}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Out
                </Button>
              </div>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className={buttonVariants({ variant: "secondary", size: "sm" })}
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className={buttonVariants({ variant: "default", size: "sm" })}
                >
                  Join free
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
