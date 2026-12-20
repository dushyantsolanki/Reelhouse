"use client";

import * as React from "react";
import Link from "next/link";
import { Bookmark, Film } from "lucide-react";
import { MovieCard } from "@/components/user/movie-card";
import { buttonVariants } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import type { MovieWithUserState } from "@/lib/types";

export function WatchlistClient({
  initialMovies,
}: {
  initialMovies: MovieWithUserState[];
}) {
  const [movies, setMovies] = React.useState(initialMovies);
  const { toast } = useToast();

  const handleToggle = async (movieId: string) => {
    try {
      const res = await fetch("/api/watchlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ movieId }),
      });
      if (!res.ok) throw new Error("Failed");
      setMovies((prev) => prev.filter((m) => m.id !== movieId));
      toast({ title: "Removed from Watchlist", variant: "success" });
    } catch {
      toast({ title: "Unable to update watchlist", variant: "error" });
    }
  };

  if (movies.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-6 py-24 text-center dark:border-white/12 dark:bg-zinc-950/60">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-200 bg-white text-amber-600 dark:border-white/10 dark:bg-zinc-900 dark:text-amber-300">
          <Bookmark className="h-5 w-5" />
        </div>
        <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
          Your watchlist is empty
        </h2>
        <p className="mt-1.5 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
          Bookmark films across the library to queue them up for your next movie
          night.
        </p>
        <Link
          href="/"
          className={buttonVariants({ variant: "default", className: "mt-6" })}
        >
          <Film className="h-4 w-4" />
          Browse Movies
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {movies.map((movie, idx) => (
        <MovieCard
          key={movie.id}
          movie={movie}
          onToggleWatchlist={handleToggle}
          index={idx}
        />
      ))}
    </div>
  );
}
