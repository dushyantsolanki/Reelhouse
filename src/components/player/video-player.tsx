"use client";

import * as React from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn, formatSeconds } from "@/lib/utils";

interface ReelhouseVideoPlayerProps {
  movieId: string;
  title: string;
  src: string;
  poster?: string;
  sourceType: "gdrive" | "direct";
  driveFileId: string | null;
  initialPositionSeconds?: number;
  isAuthenticated: boolean;
}

function GoogleDriveEmbed({
  title,
  driveFileId,
}: {
  title: string;
  driveFileId: string;
}) {
  const embedSrc = `https://drive.google.com/file/d/${encodeURIComponent(
    driveFileId
  )}/preview`;
  const externalUrl = `https://drive.google.com/file/d/${encodeURIComponent(
    driveFileId
  )}/view`;

  React.useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[120] flex flex-col bg-black pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      {/* Minimal Top Bar */}
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-zinc-950 px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md px-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Back</span>
          </Link>
          <p className="truncate text-sm font-medium text-white">{title}</p>
        </div>
        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "h-8 shrink-0 border-white/15 bg-zinc-900 px-2.5 text-xs text-zinc-100 hover:bg-zinc-800"
          )}
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Open in Drive</span>
          <span className="sm:hidden">Drive</span>
        </a>
      </div>

      {/* Full-Viewport Untransformed Google Drive Embed */}
      <div className="relative flex flex-1 flex-col items-center justify-center gap-4 overflow-hidden bg-black">
        <div className="relative aspect-video w-full max-h-full bg-black landscape:aspect-auto landscape:h-full">
          <iframe
            src={embedSrc}
            title={title}
            loading="eager"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen; web-share"
            allowFullScreen
            className="absolute inset-0 block h-full w-full border-0"
          />
        </div>
        <p className="px-4 text-center text-xs text-zinc-400 landscape:hidden">
          Rotate your phone sideways for full-width video &amp; controls.
        </p>
      </div>
    </div>
  );
}

export function ReelhouseVideoPlayer({
  movieId,
  title,
  src,
  poster,
  sourceType,
  driveFileId,
  initialPositionSeconds = 0,
  isAuthenticated,
}: ReelhouseVideoPlayerProps) {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const lastSavedRef = React.useRef(0);

  // Always open Google Drive's official embedded player full-viewport with no mode buttons
  if (sourceType === "gdrive" && driveFileId) {
    return <GoogleDriveEmbed title={title} driveFileId={driveFileId} />;
  }

  // Native browser video element for direct HTTPS MP4 URLs
  return (
    <div className="-mx-4 w-[calc(100%+2rem)] overflow-hidden border-y border-white/10 bg-black shadow-2xl sm:mx-0 sm:w-full sm:rounded-xl sm:border">
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        controls
        playsInline
        preload="metadata"
        onLoadedMetadata={(e) => {
          if (initialPositionSeconds > 10) {
            try {
              e.currentTarget.currentTime = initialPositionSeconds;
            } catch {
              // ignore seek error before ready
            }
          }
        }}
        onTimeUpdate={(e) => {
          if (!isAuthenticated) return;
          const now = Date.now();
          if (now - lastSavedRef.current < 5000) return;
          const pos = e.currentTarget.currentTime;
          const dur = e.currentTarget.duration;
          if (!Number.isFinite(pos) || pos < 5) return;
          lastSavedRef.current = now;
          fetch("/api/progress", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              movieId,
              positionSeconds: Math.round(pos),
              durationSeconds: Number.isFinite(dur) ? Math.round(dur) : 0,
            }),
          }).catch(() => {});
        }}
        className="aspect-video w-full bg-black object-contain"
        title={
          initialPositionSeconds > 10
            ? `${title} (resumed from ${formatSeconds(initialPositionSeconds)})`
            : title
        }
      />
    </div>
  );
}
