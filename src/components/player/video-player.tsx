"use client";

import * as React from "react";
import { ExternalLink } from "lucide-react";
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

  // Always use Google Drive's official embedded player (no CSS transform so mobile touch works 1:1)
  if (sourceType === "gdrive" && driveFileId) {
    const embedSrc = `https://drive.google.com/file/d/${encodeURIComponent(
      driveFileId
    )}/preview`;
    const externalUrl = `https://drive.google.com/file/d/${encodeURIComponent(
      driveFileId
    )}/view`;

    return (
      <div className="-mx-4 w-[calc(100%+2rem)] space-y-2.5 sm:mx-0 sm:w-full">
        <div className="relative overflow-hidden border-y border-white/10 bg-black shadow-2xl sm:rounded-xl sm:border">
          <div className="relative aspect-video min-h-[240px] w-full sm:min-h-0">
            <iframe
              src={embedSrc}
              title={title}
              loading="eager"
              allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
              allowFullScreen
              className="absolute inset-0 block h-full w-full border-0"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 px-4 sm:px-0">
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Tap video for controls, or open directly in Google Drive app.
          </p>
          <a
            href={externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "h-8 shrink-0 text-xs"
            )}
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open in Drive
          </a>
        </div>
      </div>
    );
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
