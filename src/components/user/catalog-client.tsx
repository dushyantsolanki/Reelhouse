"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Check,
  ChevronRight,
  Clock,
  Film,
  HardDrive,
  Play,
  Search,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { MovieCard } from "@/components/user/movie-card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { cn, formatDuration, getSafeImageUrl } from "@/lib/utils";
import type { MovieWithUserState } from "@/lib/types";

interface CatalogClientProps {
  initialMovies: MovieWithUserState[];
  genres: string[];
  continueWatching: MovieWithUserState[];
  isAuthenticated: boolean;
}

export function CatalogClient({
  initialMovies,
  genres,
  continueWatching,
  isAuthenticated,
}: CatalogClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [movies, setMovies] = React.useState(initialMovies);
  const [selectedGenre, setSelectedGenre] = React.useState("All");
  const [sortBy, setSortBy] = React.useState<"newest" | "rating" | "views" | "year" | "title">("newest");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [heroIndex, setHeroIndex] = React.useState(0);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  const featuredMovies = React.useMemo(() => {
    const featured = movies.filter((m) => m.isFeatured);
    return featured.length > 0 ? featured : movies.slice(0, 2);
  }, [movies]);

  const activeHero = featuredMovies[heroIndex % Math.max(1, featuredMovies.length)] ?? null;

  // Cycle hero slowly when user has multiple featured titles
  React.useEffect(() => {
    if (featuredMovies.length <= 1) return;
    const timer = window.setInterval(() => {
      setHeroIndex((i) => (i + 1) % featuredMovies.length);
    }, 9000);
    return () => window.clearInterval(timer);
  }, [featuredMovies.length]);

  // Press "/" to focus search
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filteredMovies = React.useMemo(() => {
    let list = [...movies];
    if (selectedGenre !== "All") {
      list = list.filter(
        (m) => m.genre.toLowerCase() === selectedGenre.toLowerCase()
      );
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.synopsis.toLowerCase().includes(q) ||
          m.director.toLowerCase().includes(q) ||
          m.genre.toLowerCase().includes(q) ||
          m.castList.toLowerCase().includes(q)
      );
    }
    switch (sortBy) {
      case "rating":
        list.sort((a, b) => b.rating - a.rating);
        break;
      case "views":
        list.sort((a, b) => b.viewsCount - a.viewsCount);
        break;
      case "year":
        list.sort((a, b) => b.releaseYear - a.releaseYear);
        break;
      case "title":
        list.sort((a, b) => a.title.localeCompare(b.title));
        break;
      default:
        break;
    }
    return list;
  }, [movies, selectedGenre, searchQuery, sortBy]);

  const handleToggleWatchlist = async (movieId: string) => {
    if (!isAuthenticated) {
      toast({
        title: "Sign in to save films",
        description: "Create a free account to build your personal watchlist.",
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
      if (!res.ok) throw new Error(data.error || "Failed to update watchlist");

      setMovies((prev) =>
        prev.map((m) =>
          m.id === movieId ? { ...m, inWatchlist: data.inWatchlist } : m
        )
      );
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

  const heroBackdrop = activeHero
    ? getSafeImageUrl(activeHero.backdropUrl || activeHero.posterUrl) ||
    "/posters/sintel-backdrop.jpg"
    : null;

  return (
    <div className="min-h-screen">
      {/* Editorial Full-Bleed Cinema Hero */}
      {activeHero && (
        <section className="relative min-h-[78vh] w-full overflow-hidden border-b border-zinc-200 dark:border-white/[0.06] sm:min-h-[82vh]">
          {heroBackdrop && (
            <div className="absolute inset-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={activeHero.id}
                src={heroBackdrop}
                alt={activeHero.title}
                className="h-full w-full object-cover object-center transition-opacity duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-950/75 to-zinc-950/15" />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-black/45" />
            </div>
          )}

          <div className="relative mx-auto flex min-h-[78vh] max-w-7xl flex-col justify-end px-4 pb-16 pt-28 sm:min-h-[82vh] sm:px-6 lg:px-8 lg:pb-20">
            <div className="max-w-2xl animate-reveal" key={activeHero.id}>
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <Badge variant="default" className="border-sky-400/30 bg-amber-500/20 text-sky-200">
                  <Sparkles className="h-3 w-3" />
                  Featured Selection
                </Badge>
                <Badge variant="secondary" className="border-white/15 bg-black/45 font-mono text-zinc-100 backdrop-blur-sm">
                  {activeHero.quality}
                </Badge>
                {activeHero.sourceType === "gdrive" && (
                  <Badge variant="drive" className="border-sky-400/30 bg-sky-500/20 text-sky-200">
                    <HardDrive className="h-3 w-3" />
                    Google Drive Stream
                  </Badge>
                )}
              </div>

              <h1 className="text-5xl font-bold leading-[1.02] tracking-tight text-white sm:text-6xl lg:text-7xl">
                {activeHero.title}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-zinc-300">
                <span className="inline-flex items-center gap-1 font-medium text-amber-300">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-300" />
                  <span className="font-mono">{activeHero.rating.toFixed(1)}</span>
                </span>
                <span className="font-mono">{activeHero.releaseYear}</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-zinc-400" />
                  {formatDuration(activeHero.durationMinutes)}
                </span>
                <span>{activeHero.genre}</span>
                {activeHero.director && (
                  <span className="text-zinc-400">
                    Dir. <span className="text-zinc-200">{activeHero.director}</span>
                  </span>
                )}
              </div>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-300/95 sm:text-base line-clamp-3">
                {activeHero.synopsis}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href={`/watch/${activeHero.slug || activeHero.id}`}
                  className={buttonVariants({ size: "lg" })}
                >
                  <Play className="h-4 w-4 fill-current" />
                  Watch Now
                </Link>
                <Button
                  variant="secondary"
                  size="lg"
                  className="border-white/20 bg-white/12 text-white backdrop-blur-md hover:bg-white/20 dark:border-white/15 dark:bg-zinc-900/75"
                  onClick={() => handleToggleWatchlist(activeHero.id)}
                >
                  {activeHero.inWatchlist ? (
                    <>
                      <Check className="h-4 w-4 text-amber-300" />
                      In Watchlist
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-4 w-4" />
                      Save to Watchlist
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Hero slide selector dots */}
            {featuredMovies.length > 1 && (
              <div className="mt-10 flex items-center gap-2">
                {featuredMovies.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setHeroIndex(idx)}
                    aria-label={`Show featured movie ${item.title}`}
                    className={cn(
                      "h-1.5 rounded-full transition-all duration-300 cursor-pointer",
                      idx === heroIndex % featuredMovies.length
                        ? "w-8 bg-amber-500"
                        : "w-2 bg-white/30 hover:bg-white/60"
                    )}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <main className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
        {/* Continue Watching Rail */}
        {continueWatching.length > 0 && (
          <section>
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <h2 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white sm:text-3xl">
                  Continue Watching
                </h2>
                <ChevronRight className="h-5 w-5 text-zinc-500" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {continueWatching.map((movie, idx) => (
                <MovieCard
                  key={movie.id}
                  movie={movie}
                  onToggleWatchlist={handleToggleWatchlist}
                  showProgress
                  index={idx}
                />
              ))}
            </div>
          </section>
        )}

        {/* Catalog Filter Bar + Movie Grid */}
        <section id="catalog" className="space-y-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-600 dark:text-amber-400/90">
                Curated Library
              </p>
              <h2 className="mt-1 text-3xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-4xl">
                Now Streaming
              </h2>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                <Input
                  ref={searchInputRef}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search titles, directors... (/)"
                  className="pl-9 pr-8"
                  aria-label="Search movies"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-200 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <Select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="w-full sm:w-40"
                aria-label="Sort movies"
              >
                <option value="newest">Sort: Featured</option>
                <option value="rating">Highest Rated</option>
                <option value="views">Most Watched</option>
                <option value="year">Release Year</option>
                <option value="title">Title (A–Z)</option>
              </Select>
            </div>
          </div>

          {/* Genre Pills */}
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            {["All", ...genres].map((genre) => {
              const active = selectedGenre === genre;
              return (
                <button
                  key={genre}
                  type="button"
                  onClick={() => setSelectedGenre(genre)}
                  className={cn(
                    "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer",
                    active
                      ? "border-amber-500/35 dark:border-amber-500 bg-amber-500 text-zinc-100 dark:bg-amber-500 dark:text-zinc-950 shadow-[0_0_20px_rgba(245,158,11,0.22)]"
                      : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 dark:border-white/10 dark:bg-zinc-900/65 dark:text-zinc-300 dark:hover:border-white/25 dark:hover:bg-zinc-800"
                  )}
                >
                  {genre}
                </button>
              );
            })}
          </div>

          {/* Results Grid */}
          {filteredMovies.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 px-6 py-20 text-center dark:border-white/12 dark:bg-zinc-950/60">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-500 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-400">
                <Film className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-zinc-950 dark:text-white">
                No matching films found
              </h3>
              <p className="mt-1 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
                Try clearing your search or selecting a different genre filter.
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-5"
                onClick={() => {
                  setSelectedGenre("All");
                  setSearchQuery("");
                }}
              >
                Reset Filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {filteredMovies.map((movie, idx) => (
                <MovieCard
                  key={movie.id}
                  movie={movie}
                  onToggleWatchlist={handleToggleWatchlist}
                  index={idx}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
