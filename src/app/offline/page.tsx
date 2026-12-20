import Link from "next/link";
import { WifiOff, Film } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/12 text-amber-600 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-400">
        <WifiOff className="h-7 w-7" />
      </div>
      <h1 className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">
        You&apos;re currently offline
      </h1>
      <p className="mt-3 max-w-md text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
        Reelhouse couldn&apos;t reach the streaming catalog right now. Check your
        connection and try again — previously visited posters and app shell stay
        cached for instant relaunch.
      </p>
      <div className="mt-8 flex items-center gap-3">
        <Link href="/" className={buttonVariants({ variant: "default" })}>
          <Film className="h-4 w-4" />
          Retry Home
        </Link>
      </div>
    </main>
  );
}
