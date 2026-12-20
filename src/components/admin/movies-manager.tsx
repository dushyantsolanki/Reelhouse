"use client";

import * as React from "react";
import Link from "next/link";
import {
  ExternalLink,
  HardDrive,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { MovieFormDialog } from "@/components/admin/movie-form-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { TablePagination } from "@/components/ui/pagination";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import {
  cn,
  formatCompactNumber,
  formatDuration,
  getSafeImageUrl,
} from "@/lib/utils";
import type { MovieRecord } from "@/lib/types";

type FilterTab = "all" | "published" | "draft" | "featured" | "gdrive";

export function MoviesManager({
  initialMovies,
}: {
  initialMovies: MovieRecord[];
}) {
  const { toast } = useToast();
  const [movies, setMovies] = React.useState(initialMovies);
  const [search, setSearch] = React.useState("");
  const [tab, setTab] = React.useState<FilterTab>("all");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingMovie, setEditingMovie] = React.useState<MovieRecord | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = React.useState<MovieRecord | null>(
    null
  );
  const [deleting, setDeleting] = React.useState(false);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return movies.filter((m) => {
      if (tab === "published" && !m.isPublished) return false;
      if (tab === "draft" && m.isPublished) return false;
      if (tab === "featured" && !m.isFeatured) return false;
      if (tab === "gdrive" && m.sourceType !== "gdrive") return false;
      if (q) {
        return (
          m.title.toLowerCase().includes(q) ||
          m.genre.toLowerCase().includes(q) ||
          (m.driveFileId || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [movies, search, tab]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedMovies = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const handleSaved = (saved: MovieRecord) => {
    setMovies((prev) => {
      const idx = prev.findIndex((m) => m.id === saved.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = saved;
        return next;
      }
      return [saved, ...prev];
    });
  };

  const handleQuickPatch = async (
    movie: MovieRecord,
    patch: { isPublished?: boolean; isFeatured?: boolean }
  ) => {
    const prevMovies = movies;
    setMovies((prev) =>
      prev.map((m) => (m.id === movie.id ? { ...m, ...patch } : m))
    );
    try {
      const res = await fetch(
        `/api/admin/movies/${encodeURIComponent(movie.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        }
      );
      if (!res.ok) throw new Error("Update failed");
      toast({
        title: "Updated",
        description: movie.title,
        variant: "success",
      });
    } catch {
      setMovies(prevMovies);
      toast({ title: "Could not update movie", variant: "error" });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/admin/movies/${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Failed");
      setMovies((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      toast({
        title: "Movie deleted",
        description: deleteTarget.title,
        variant: "success",
      });
      setDeleteTarget(null);
    } catch {
      toast({ title: "Could not delete movie", variant: "error" });
    } finally {
      setDeleting(false);
    }
  };

  const tabs: { id: FilterTab; label: string; count: number }[] = [
    { id: "all", label: "All", count: movies.length },
    {
      id: "published",
      label: "Published",
      count: movies.filter((m) => m.isPublished).length,
    },
    {
      id: "draft",
      label: "Drafts",
      count: movies.filter((m) => !m.isPublished).length,
    },
    {
      id: "gdrive",
      label: "Google Drive",
      count: movies.filter((m) => m.sourceType === "gdrive").length,
    },
    {
      id: "featured",
      label: "Featured",
      count: movies.filter((m) => m.isFeatured).length,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">
            Movies &amp; Google Drive Links
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Add, verify, publish, and feature streaming titles shown in the User
            Panel.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingMovie(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Movie
        </Button>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-zinc-200 p-4 dark:border-white/[0.07] lg:flex-row lg:items-center lg:justify-between">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setPage(1);
                }}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  tab === item.id
                    ? "border border-amber-500/35 bg-amber-500/12 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                    : "border border-transparent text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-zinc-200"
                )}
              >
                {item.label}
                <span className="font-mono text-[10px] opacity-75">
                  {item.count}
                </span>
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search title, genre, Drive ID..."
              className="pl-9"
            />
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Movie</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Details</TableHead>
              <TableHead>Views</TableHead>
              <TableHead>Published</TableHead>
              <TableHead>Featured</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedMovies.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-14 text-center text-sm text-zinc-500"
                >
                  No movies match this filter yet. Click &quot;Add Movie&quot; to
                  add a Google Drive link.
                </TableCell>
              </TableRow>
            ) : (
              paginatedMovies.map((movie) => {
                const poster =
                  getSafeImageUrl(movie.posterUrl) || "/posters/sintel.jpg";
                return (
                  <TableRow key={movie.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="h-14 w-10 shrink-0 overflow-hidden rounded border border-zinc-200 bg-zinc-100 dark:border-white/10 dark:bg-zinc-900">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={poster}
                            alt={movie.title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-zinc-950 dark:text-white max-w-[200px]">
                            {movie.title}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                            <span>{movie.genre}</span>
                            <span>•</span>
                            <span className="font-mono">{movie.releaseYear}</span>
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      {movie.sourceType === "gdrive" ? (
                        <div className="space-y-1">
                          <Badge variant="drive">
                            <HardDrive className="h-3 w-3" />
                            Google Drive
                          </Badge>
                          {movie.driveFileId && (
                            <p className="max-w-[140px] truncate font-mono text-[10px] text-zinc-500">
                              {movie.driveFileId}
                            </p>
                          )}
                        </div>
                      ) : (
                        <Badge variant="muted">Direct HTTPS</Badge>
                      )}
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
                        <span className="inline-flex items-center gap-1 text-amber-800/80 dark:text-amber-200">
                          <Star className="h-3 w-3 fill-amber-500 text-amber-600 dark:fill-amber-400 dark:text-amber-200" />
                          <span className="font-mono">
                            {movie.rating.toFixed(1)}
                          </span>
                        </span>
                        <span className="font-mono text-zinc-500 dark:text-zinc-400">
                          {formatDuration(movie.durationMinutes)}
                        </span>
                        <span className="rounded border border-zinc-200 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:border-white/10 dark:text-zinc-400">
                          {movie.quality}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="font-mono text-xs text-zinc-700 dark:text-zinc-300">
                      {formatCompactNumber(movie.viewsCount)}
                    </TableCell>

                    <TableCell>
                      <Switch
                        checked={movie.isPublished}
                        onCheckedChange={(val) =>
                          handleQuickPatch(movie, { isPublished: val })
                        }
                        aria-label={`Toggle published for ${movie.title}`}
                      />
                    </TableCell>

                    <TableCell>
                      <Switch
                        checked={movie.isFeatured}
                        onCheckedChange={(val) =>
                          handleQuickPatch(movie, { isFeatured: val })
                        }
                        aria-label={`Toggle featured for ${movie.title}`}
                      />
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/watch/${movie.slug || movie.id}`}
                          target="_blank"
                          title="Preview in player"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-white"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          title="Edit movie"
                          onClick={() => {
                            setEditingMovie(movie);
                            setDialogOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          title="Delete movie"
                          className="hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400"
                          onClick={() => setDeleteTarget(movie)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>

        <TablePagination
          totalItems={filtered.length}
          page={currentPage}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          itemLabel="movies"
        />
      </Card>

      <MovieFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        movie={editingMovie}
        onSaved={handleSaved}
      />

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent
          className="max-w-md"
          onClose={() => setDeleteTarget(null)}
        >
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/12 text-red-600 dark:text-red-400">
                <Trash2 className="h-4 w-4" />
              </div>
              <div className="space-y-0.5">
                <DialogTitle>Delete movie?</DialogTitle>
                <DialogDescription>This action cannot be undone.</DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <DialogBody className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
            This will permanently remove{" "}
            <strong className="font-semibold text-zinc-950 dark:text-white">
              {deleteTarget?.title}
            </strong>{" "}
            from the catalog and user watchlists. Your Google Drive file itself
            will not be deleted.
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Delete Movie"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
