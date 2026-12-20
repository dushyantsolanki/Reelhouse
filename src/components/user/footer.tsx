import Link from "next/link";
import { BrandLogo } from "@/components/brand/logo";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-zinc-200 bg-white/95 dark:border-white/[0.07] dark:bg-zinc-950/80">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="space-y-1.5">
          <BrandLogo />
          <p className="text-xs text-zinc-500">
            Private cinema streaming · Powered by Google Drive &amp; @videojs/react
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-xs text-zinc-600 dark:text-zinc-400">
          <Link href="/" className="hover:text-zinc-950 dark:hover:text-white transition-colors">
            Browse
          </Link>
          <Link href="/watchlist" className="hover:text-zinc-950 dark:hover:text-white transition-colors">
            Watchlist
          </Link>
          <Link href="/admin" className="hover:text-zinc-950 dark:hover:text-white transition-colors">
            Admin Panel
          </Link>
          <Link href="/login" className="hover:text-zinc-950 dark:hover:text-white transition-colors">
            Account
          </Link>
        </div>
      </div>
    </footer>
  );
}
