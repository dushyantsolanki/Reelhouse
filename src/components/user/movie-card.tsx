"use client";

import * as React from "react";
import Link from "next/link";
import { Bookmark, Check, HardDrive, Play, Star } from "lucide-react";
import { cn, formatDuration, getSafeImageUrl } from "@/lib/utils";
import type { MovieWithUserState } from "@/lib/types";

interface MovieCardProps {
  movie: MovieWithUserState;
  onToggleWatchlist?: (movieId: string) => void;
  showProgress?: boolean;
  index?: number;
}

export function MovieCard({
  movie,
  onToggleWatchlist,
  showProgress = true,
  index = 0,
}: MovieCardProps) {
  const poster = getSafeImageUrl(movie.posterUrl) || "/posters/sintel.jpg";
  const progressPct =
    showProgress &&
    movie.progress &&
    movie.progress.durationSeconds > 0
      ? Math.min(
          100,
          Math.max(
            4,
            Math.round(
              (movie.progress.positionSeconds / movie.progress.durationSeconds) *
                100
            )
          )
        )
      : 0;

  return (
    <article
      className="group relative flex flex-col animate-reveal"
      style={{ animationDelay: `${Math.min(index * 45, 360)}ms` }}
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-zinc-200/90 bg-zinc-200 shadow-sm transition-all duration-300 group-hover:-translate-y-1 group-hover:border-amber-500/50 group-hover:shadow-xl dark:border-white/[0.08] dark:bg-zinc-900 dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)] dark:group-hover:border-amber-500/35 dark:group-hover:shadow-[0_18px_40px_rgba(0,0,0,0.65)]">
        <Link href={`/watch/${movie.slug || movie.id}`} className="block h-full w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={poster}
            alt={movie.title}
            loading={index < 5 ? "eager" : "lazy"}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-95" />

          {/* Hover Play Prism */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-all duration-300 group-hover:opacity-100">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-400/50 bg-amber-500 text-zinc-100 dark:bg-amber-500 dark:text-zinc-950 shadow-[0_0_28px_rgba(245,158,11,0.5)] transition-transform duration-200 group-hover:scale-105">
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            </span>
          </div>
        </Link>

        {/* Top badges */}
        <div className="pointer-events-none absolute left-2.5 right-2.5 top-2.5 flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <span className="rounded border border-white/15 bg-black/65 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-100 backdrop-blur-md">
              {movie.quality}
            </span>
            {movie.sourceType === "gdrive" && (
              <span
                className="inline-flex items-center gap-0.5 rounded border border-sky-400/30 bg-sky-950/75 px-1.5 py-0.5 text-[10px] font-medium text-sky-300 backdrop-blur-md"
                title="Streamed via Google Drive"
              >
                <HardDrive className="h-2.5 w-2.5" />
                Drive
              </span>
            )}
          </div>

          {onToggleWatchlist && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleWatchlist(movie.id);
              }}
              aria-label={
                movie.inWatchlist ? "Remove from watchlist" : "Add to watchlist"
              }
              title={
                movie.inWatchlist ? "Saved in Watchlist" : "Add to Watchlist"
              }
              className={cn(
                "pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-md transition-all cursor-pointer",
                movie.inWatchlist
                  ? "border-amber-400/50 bg-amber-500 text-zinc-100 dark:bg-amber-500 dark:text-zinc-950"
                  : "border-white/20 bg-black/60 text-zinc-200 hover:border-amber-500/50 hover:text-amber-300"
              )}
            >
              {movie.inWatchlist ? (
                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
              ) : (
                <Bookmark className="h-3.5 w-3.5" />
              )}
            </button>
          )}
        </div>

        {/* Bottom rating + duration inside card */}
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-[11px] font-medium text-zinc-200">
          <span className="inline-flex items-center gap-1 rounded bg-black/60 px-1.5 py-0.5 backdrop-blur-sm">
            <Star className="h-3 w-3 fill-amber-400 text-amber-300" />
            <span className="font-mono">{movie.rating.toFixed(1)}</span>
          </span>
          <span className="rounded bg-black/60 px-1.5 py-0.5 font-mono text-zinc-300 backdrop-blur-sm">
            {formatDuration(movie.durationMinutes)}
          </span>
        </div>

        {/* Continue watching progress bar */}
        {progressPct > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
            <div
              className="h-full bg-amber-500 transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>

      <Link
        href={`/watch/${movie.slug || movie.id}`}
        className="mt-2.5 block px-0.5 focus-visible:outline-none"
      >
        <h3 className="truncate text-sm font-semibold text-zinc-950 transition-colors group-hover:text-amber-600 dark:text-zinc-100 dark:group-hover:text-amber-300">
          {movie.title}
        </h3>
        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="font-mono">{movie.releaseYear}</span>
          <span className="text-zinc-300 dark:text-zinc-500">•</span>
          <span className="truncate">{movie.genre}</span>
        </div>
      </Link>
    </article>
  );
}
