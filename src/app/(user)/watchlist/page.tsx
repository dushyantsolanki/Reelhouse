import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getUserWatchlist } from "@/lib/movies";
import { WatchlistClient } from "@/components/user/watchlist-client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "My Watchlist",
};

export default async function WatchlistPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login?next=/watchlist");
  }

  const movies = await getUserWatchlist(session.sub);

  return (
    <main className="mx-auto max-w-7xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-1">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-600 dark:text-amber-400/90">
          Personal Queue
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-4xl">
          Watchlist
        </h1>
      </div>

      <WatchlistClient initialMovies={movies} />
    </main>
  );
}
