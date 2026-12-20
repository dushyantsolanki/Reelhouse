"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  Check,
  Clock,
  Eye,
  Globe,
  HardDrive,
  MonitorPlay,
  Share2,
  Star,
} from "lucide-react";
import { ReelhouseVideoPlayer } from "@/components/player/video-player";
import { MovieCard } from "@/components/user/movie-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import {
  cn,
  formatCompactNumber,
  formatDuration,
  getSafeImageUrl,
} from "@/lib/utils";
import type { MovieWithUserState } from "@/lib/types";

interface WatchClientProps {
  movie: MovieWithUserState;
  relatedMovies: MovieWithUserState[];
  isAuthenticated: boolean;
}

export function WatchClient({
  movie: initialMovie,
  relatedMovies,
  isAuthenticated,
}: WatchClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [movie, setMovie] = React.useState(initialMovie);
  const [playerMode, setPlayerMode] = React.useState<"videojs" | "embed">(
    "videojs"
  );
  const [views, setViews] = React.useState(initialMovie.viewsCount);
  const viewTrackedRef = React.useRef(false);

  // Track view once per visit
  React.useEffect(() => {
    if (viewTrackedRef.current) return;
    viewTrackedRef.current = true;
    fetch(`/api/movies/${encodeURIComponent(movie.id)}?track=1`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.movie?.viewsCount) {
          setViews(data.movie.viewsCount);
        }
      })
      .catch(() => {});
  }, [movie.id]);

  const handleToggleWatchlist = async (movieId: string) => {
    if (!isAuthenticated) {
      toast({
        title: "Sign in to save films",
        description: "Sign in or register to manage your watchlist.",
      });
      router.push("/login");
      return;
    }

    try {
      const res = await fetch("/api/watchlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ movieId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");

      if (movieId === movie.id) {
        setMovie((prev) => ({ ...prev, inWatchlist: data.inWatchlist }));
      }
      toast({
        title: data.inWatchlist ? "Added to Watchlist" : "Removed from Watchlist",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Could not update watchlist",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: movie.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copied to clipboard", variant: "success" });
    } catch {
      // User cancelled share
    }
  };

  const poster =
    getSafeImageUrl(movie.backdropUrl || movie.posterUrl) ||
    "/posters/sintel-backdrop.jpg";

  return (
    <main className="mx-auto max-w-7xl px-4 pb-20 pt-24 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to library
        </Link>

        {/* Source Player Toggle for Google Drive titles */}
        {movie.sourceType === "gdrive" && movie.driveFileId && (
          <div className="inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-100 p-1 text-xs dark:border-white/10 dark:bg-zinc-900/85">
            <button
              type="button"
              onClick={() => setPlayerMode("videojs")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-medium transition-colors cursor-pointer",
                playerMode === "videojs"
                  ? "bg-amber-500 text-zinc-100 dark:bg-amber-500 dark:text-zinc-950"
                  : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
              )}
            >
              <MonitorPlay className="h-3.5 w-3.5" />
              Video.js Stream
            </button>
            <button
              type="button"
              onClick={() => setPlayerMode("embed")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-medium transition-colors cursor-pointer",
                playerMode === "embed"
                  ? "bg-amber-500 text-zinc-100 dark:bg-amber-500 dark:text-zinc-950"
                  : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
              )}
            >
              <HardDrive className="h-3.5 w-3.5" />
              Drive Embed
            </button>
          </div>
        )}
      </div>

      {/* @videojs/react Theater Player */}
      <ReelhouseVideoPlayer
        movieId={movie.id}
        title={movie.title}
        src={`/api/stream/${encodeURIComponent(movie.id)}`}
        poster={poster}
        sourceType={movie.sourceType}
        driveFileId={movie.driveFileId}
        initialPositionSeconds={movie.progress?.positionSeconds ?? 0}
        isAuthenticated={isAuthenticated}
        playerMode={playerMode}
        onSwitchMode={setPlayerMode}
      />

      {/* Movie Details */}
      <section className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default">{movie.genre}</Badge>
              <Badge variant="secondary" className="font-mono">
                {movie.quality}
              </Badge>
              {movie.sourceType === "gdrive" ? (
                <Badge variant="drive">
                  <HardDrive className="h-3 w-3" />
                  Google Drive Source
                </Badge>
              ) : (
                <Badge variant="muted">Direct HD Stream</Badge>
              )}
            </div>

            <h1 className="text-3xl font-bold leading-tight tracking-tight text-zinc-950 dark:text-white sm:text-4xl">
              {movie.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-zinc-600 dark:text-zinc-300">
              <span className="inline-flex items-center gap-1 font-medium text-amber-800/80 dark:text-amber-200">
                <Star className="h-4 w-4 fill-amber-500 text-amber-600 dark:fill-amber-400 dark:text-amber-200" />
                <span className="font-mono">{movie.rating.toFixed(1)}</span>
                <span className="text-zinc-400 dark:text-zinc-500">/10</span>
              </span>
              <span className="font-mono">{movie.releaseYear}</span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                {formatDuration(movie.durationMinutes)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                {movie.language}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                <span className="font-mono">{formatCompactNumber(views)}</span> views
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant={movie.inWatchlist ? "secondary" : "default"}
              onClick={() => handleToggleWatchlist(movie.id)}
            >
              {movie.inWatchlist ? (
                <>
                  <Check className="h-4 w-4 text-amber-600 dark:text-amber-300" />
                  Saved in Watchlist
                </>
              ) : (
                <>
                  <Bookmark className="h-4 w-4" />
                  Add to Watchlist
                </>
              )}
            </Button>
            <Button variant="outline" onClick={handleShare}>
              <Share2 className="h-4 w-4" />
              Share
            </Button>
          </div>

          <Separator />

          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500 dark:text-zinc-400">
              Synopsis
            </h2>
            <p className="max-w-3xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-300 sm:text-base">
              {movie.synopsis}
            </p>
          </div>
        </div>

        {/* Credits / Specs Card */}
        <aside className="h-fit rounded-xl border border-zinc-200 bg-card p-5 shadow-sm space-y-4 dark:border-white/[0.085]">
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500 dark:text-zinc-400">
            Film Details
          </h2>
          <dl className="space-y-3 text-sm">
            {movie.director && (
              <div>
                <dt className="text-xs text-zinc-500">Director</dt>
                <dd className="mt-0.5 font-medium text-zinc-950 dark:text-zinc-100">
                  {movie.director}
                </dd>
              </div>
            )}
            {movie.castList && (
              <div>
                <dt className="text-xs text-zinc-500">Cast</dt>
                <dd className="mt-0.5 text-zinc-700 dark:text-zinc-200 leading-snug">
                  {movie.castList}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-xs text-zinc-500">Player Engine</dt>
              <dd className="mt-0.5 font-mono text-xs text-amber-600 dark:text-amber-300">
                @videojs/react v10
              </dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Stream Delivery</dt>
              <dd className="mt-0.5 text-zinc-700 dark:text-zinc-200">
                {movie.sourceType === "gdrive"
                  ? "Google Drive Range Proxy + Embed Fallback"
                  : "Direct Adaptive HTTPS Stream"}
              </dd>
            </div>
            {movie.sourceType === "gdrive" && movie.driveFileId && (
              <div>
                <dt className="text-xs text-zinc-500">Drive File ID</dt>
                <dd className="mt-0.5 break-all rounded border border-zinc-200 bg-zinc-50 px-2 py-1 font-mono text-[11px] text-zinc-600 dark:border-white/[0.06] dark:bg-zinc-950 dark:text-zinc-400">
                  {movie.driveFileId}
                </dd>
              </div>
            )}
          </dl>
        </aside>
      </section>

      {/* Related Films */}
      {relatedMovies.length > 0 && (
        <section className="mt-16 space-y-5">
          <h2 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-3xl">
            More to Explore
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {relatedMovies.map((item, idx) => (
              <MovieCard key={item.id} movie={item} index={idx} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
