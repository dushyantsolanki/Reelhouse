"use client";

import * as React from "react";
import {
  CheckCircle2,
  HardDrive,
  Link2,
  Loader2,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";
import {
  formatBytes,
  getSafeImageUrl,
  MOVIE_GENRES,
  MOVIE_QUALITIES,
} from "@/lib/utils";
import type { MovieRecord } from "@/lib/types";

interface MovieFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  movie?: MovieRecord | null;
  onSaved: (movie: MovieRecord) => void;
}

interface InspectResult {
  sourceType: "gdrive" | "direct";
  driveFileId: string | null;
  normalizedUrl: string;
  thumbnailUrl: string | null;
  reachable: boolean;
  contentType: string | null;
  fileSizeBytes: number | null;
  note: string;
}

export function MovieFormDialog({
  open,
  onOpenChange,
  movie,
  onSaved,
}: MovieFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <MovieFormContent
          key={`${movie?.id ?? "new"}-${movie?.updatedAt ?? "0"}`}
          movie={movie}
          onClose={() => onOpenChange(false)}
          onSaved={onSaved}
        />
      )}
    </Dialog>
  );
}

function MovieFormContent({
  movie,
  onClose,
  onSaved,
}: {
  movie?: MovieRecord | null;
  onClose: () => void;
  onSaved: (movie: MovieRecord) => void;
}) {
  const { toast } = useToast();
  const isEditing = Boolean(movie);

  const [title, setTitle] = React.useState(movie?.title ?? "");
  const [synopsis, setSynopsis] = React.useState(movie?.synopsis ?? "");
  const [driveUrl, setDriveUrl] = React.useState(movie?.driveUrl ?? "");
  const [posterUrl, setPosterUrl] = React.useState(movie?.posterUrl ?? "");
  const [backdropUrl, setBackdropUrl] = React.useState(
    movie?.backdropUrl ?? ""
  );
  const [releaseYear, setReleaseYear] = React.useState(
    String(movie?.releaseYear ?? 2026)
  );
  const [durationMinutes, setDurationMinutes] = React.useState(
    String(movie?.durationMinutes ?? 110)
  );
  const [genre, setGenre] = React.useState(movie?.genre ?? "Sci-Fi");
  const [rating, setRating] = React.useState(String(movie?.rating ?? 8.2));
  const [quality, setQuality] = React.useState(movie?.quality ?? "1080p HD");
  const [language, setLanguage] = React.useState(movie?.language ?? "English");
  const [director, setDirector] = React.useState(movie?.director ?? "");
  const [castList, setCastList] = React.useState(movie?.castList ?? "");
  const [isFeatured, setIsFeatured] = React.useState(
    movie?.isFeatured ?? false
  );
  const [isPublished, setIsPublished] = React.useState(
    movie?.isPublished ?? true
  );

  const [saving, setSaving] = React.useState(false);
  const [inspecting, setInspecting] = React.useState(false);
  const [inspectResult, setInspectResult] = React.useState<InspectResult | null>(
    null
  );
  const [formError, setFormError] = React.useState<string | null>(null);

  const handleInspectLink = async () => {
    if (!driveUrl.trim()) {
      setFormError("Paste a Google Drive link or file ID first.");
      return;
    }
    setFormError(null);
    setInspecting(true);
    setInspectResult(null);
    try {
      const res = await fetch("/api/admin/drive/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: driveUrl.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Could not verify that link.");
        return;
      }
      setInspectResult(data);
      if (data.thumbnailUrl && !posterUrl.trim()) {
        setPosterUrl(data.thumbnailUrl);
      }
      if (data.thumbnailUrl && !backdropUrl.trim()) {
        setBackdropUrl(data.thumbnailUrl);
      }
      toast({
        title:
          data.sourceType === "gdrive"
            ? "Google Drive file detected"
            : "Direct video link verified",
        description: data.driveFileId
          ? `File ID: ${data.driveFileId}`
          : undefined,
        variant: data.reachable ? "success" : "default",
      });
    } catch {
      setFormError("Failed to run link verification.");
    } finally {
      setInspecting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const endpoint = isEditing
        ? `/api/admin/movies/${encodeURIComponent(movie!.id)}`
        : "/api/admin/movies";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          synopsis,
          driveUrl,
          posterUrl,
          backdropUrl,
          releaseYear: Number(releaseYear),
          durationMinutes: Number(durationMinutes),
          genre,
          rating: Number(rating),
          quality,
          language,
          director,
          castList,
          isFeatured,
          isPublished,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Failed to save movie.");
        return;
      }

      toast({
        title: isEditing ? "Movie updated" : "Movie added to catalog",
        description: data.movie.title,
        variant: "success",
      });
      onSaved(data.movie);
      onClose();
    } catch {
      setFormError("Network error while saving movie.");
    } finally {
      setSaving(false);
    }
  };

  const previewPoster = getSafeImageUrl(posterUrl);

  return (
    <DialogContent className="max-w-3xl" onClose={onClose}>
      <DialogHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/12 text-amber-600 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-400">
            <HardDrive className="h-5 w-5" />
          </div>
          <div className="space-y-0.5">
            <DialogTitle>
              {isEditing ? "Edit Movie" : "Add Movie from Google Drive"}
            </DialogTitle>
            <DialogDescription>
              Paste a Google Drive share link, file ID, or direct HTTPS MP4 URL.
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <DialogBody className="space-y-5">
        {formError && (
          <div className="flex items-start gap-2 rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2.5 text-xs text-red-700 dark:text-red-200">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Google Drive Link Section */}
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-4 space-y-3 dark:border-amber-500/20 dark:bg-amber-500/[0.04]">
          <div className="flex items-center justify-between gap-2">
            <Label
              htmlFor="driveUrl"
              className="flex items-center gap-1.5 text-amber-800 dark:text-amber-300"
            >
              <HardDrive className="h-3.5 w-3.5" />
              Google Drive Link / Video URL *
            </Label>
            <span className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
              Sharing: &quot;Anyone with the link&quot;
            </span>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Link2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <Input
                id="driveUrl"
                required
                value={driveUrl}
                onChange={(e) => setDriveUrl(e.target.value)}
                placeholder="https://drive.google.com/file/d/1ABC.../view?usp=sharing"
                className="pl-9 font-mono text-xs"
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={handleInspectLink}
              disabled={inspecting}
            >
              {inspecting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
              )}
              Verify Link
            </Button>
          </div>

          {inspectResult && (
            <div className="rounded-lg border border-zinc-200 bg-white p-3 text-xs space-y-1.5 dark:border-white/10 dark:bg-zinc-950/85">
              <div className="flex flex-wrap items-center gap-2">
                {inspectResult.reachable ? (
                  <Badge variant="success">
                    <CheckCircle2 className="h-3 w-3" />
                    Reachable
                  </Badge>
                ) : (
                  <Badge variant="destructive">Check Permissions</Badge>
                )}
                <Badge variant="drive">
                  {inspectResult.sourceType === "gdrive"
                    ? "Google Drive"
                    : "Direct Stream"}
                </Badge>
                {inspectResult.driveFileId && (
                  <span className="font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
                    ID: {inspectResult.driveFileId}
                  </span>
                )}
                {inspectResult.fileSizeBytes && (
                  <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                    {formatBytes(inspectResult.fileSizeBytes)}
                  </span>
                )}
              </div>
              <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {inspectResult.note}
              </p>
            </div>
          )}
        </div>

        <div className="grid gap-5 md:grid-cols-[1fr_140px]">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="title">Movie Title *</Label>
              <Input
                id="title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Interstellar Horizons"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="synopsis">Synopsis *</Label>
              <Textarea
                id="synopsis"
                required
                minLength={10}
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                placeholder="Write a compelling short synopsis for viewers..."
              />
            </div>
          </div>

          {/* Live Poster Preview */}
          <div className="space-y-1.5">
            <Label>Poster Preview</Label>
            <div className="aspect-[2/3] w-full overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 dark:border-white/10 dark:bg-zinc-900">
              {previewPoster ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewPoster}
                  alt="Poster preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center p-2 text-center text-[11px] text-zinc-500">
                  Auto-filled on Drive verify
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="genre">Genre</Label>
            <Select
              id="genre"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
            >
              {MOVIE_GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="quality">Quality</Label>
            <Select
              id="quality"
              value={quality}
              onChange={(e) => setQuality(e.target.value)}
            >
              {MOVIE_QUALITIES.map((q) => (
                <option key={q} value={q}>
                  {q}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="releaseYear">Year</Label>
            <Input
              id="releaseYear"
              type="number"
              min={1900}
              max={2035}
              value={releaseYear}
              onChange={(e) => setReleaseYear(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="durationMinutes">Minutes</Label>
            <Input
              id="durationMinutes"
              type="number"
              min={1}
              max={999}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="rating">Rating (0–10)</Label>
            <Input
              id="rating"
              type="number"
              step="0.1"
              min={0}
              max={10}
              value={rating}
              onChange={(e) => setRating(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="language">Language</Label>
            <Input
              id="language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              placeholder="English"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="director">Director</Label>
            <Input
              id="director"
              value={director}
              onChange={(e) => setDirector(e.target.value)}
              placeholder="Director name"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="posterUrl">Poster Image URL (optional)</Label>
            <Input
              id="posterUrl"
              value={posterUrl}
              onChange={(e) => setPosterUrl(e.target.value)}
              placeholder="Leave blank to use Drive thumbnail"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="backdropUrl">Hero Backdrop URL (optional)</Label>
            <Input
              id="backdropUrl"
              value={backdropUrl}
              onChange={(e) => setBackdropUrl(e.target.value)}
              placeholder="Defaults to poster URL"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="castList">Cast (optional)</Label>
          <Input
            id="castList"
            value={castList}
            onChange={(e) => setCastList(e.target.value)}
            placeholder="Actor One, Actor Two, Actor Three"
          />
        </div>

          <div className="flex flex-wrap items-center gap-6 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 dark:border-white/[0.08] dark:bg-zinc-900/45">
            <div className="flex items-center gap-2.5">
              <Switch
                id="isPublished"
                checked={isPublished}
                onCheckedChange={setIsPublished}
              />
              <Label htmlFor="isPublished" className="cursor-pointer">
                Published (visible to users)
              </Label>
            </div>
            <div className="flex items-center gap-2.5">
              <Switch
                id="isFeatured"
                checked={isFeatured}
                onCheckedChange={setIsFeatured}
              />
              <Label htmlFor="isFeatured" className="cursor-pointer">
                Featured in Hero Banner
              </Label>
            </div>
          </div>
        </DialogBody>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEditing ? "Save Changes" : "Add Movie"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
