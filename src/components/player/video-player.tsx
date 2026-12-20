"use client";

import * as React from "react";
import { ExternalLink, Maximize2, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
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
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const [isTheater, setIsTheater] = React.useState(false);

  const embedSrc = `https://drive.google.com/file/d/${encodeURIComponent(
    driveFileId
  )}/preview`;
  const externalUrl = `https://drive.google.com/file/d/${encodeURIComponent(
    driveFileId
  )}/view`;

  // Lock background scroll & handle Escape while Theater Fullscreen is active
  React.useEffect(() => {
    if (!isTheater) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsTheater(false);
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      }
    };
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        try {
          screen.orientation?.unlock?.();
        } catch {
          // ignore unsupported orientation unlock
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("fullscreenchange", onFsChange);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("fullscreenchange", onFsChange);
    };
  }, [isTheater]);

  const enterTheater = async () => {
    setIsTheater(true);
    const el = wrapperRef.current;
    if (el?.requestFullscreen) {
      try {
        await el.requestFullscreen();
        const orientation = screen.orientation as ScreenOrientation & {
          lock?: (o: string) => Promise<void>;
        };
        await orientation?.lock?.("landscape");
      } catch {
        // Fallback: stay in full-viewport CSS theater mode (iOS Safari, etc.)
      }
    }
  };

  const exitTheater = async () => {
    setIsTheater(false);
    try {
      screen.orientation?.unlock?.();
    } catch {
      // ignore unsupported orientation unlock
    }
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // ignore exit error
      }
    }
  };

  // Single persistent DOM tree so entering/exiting Theater never reloads the iframe
  return (
    <div
      ref={wrapperRef}
      className={cn(
        isTheater
          ? "fixed inset-0 z-[120] flex flex-col bg-black pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
          : "-mx-4 w-[calc(100%+2rem)] space-y-2.5 sm:mx-0 sm:w-full"
      )}
    >
      {/* Theater Top Bar */}
      {isTheater && (
        <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-zinc-950 px-3">
          <p className="truncate text-sm font-medium text-white">{title}</p>
          <div className="flex shrink-0 items-center gap-2">
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "h-8 border-white/15 bg-zinc-900 px-2.5 text-xs text-zinc-100 hover:bg-zinc-800"
              )}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Open in Drive</span>
              <span className="sm:hidden">Drive</span>
            </a>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={exitTheater}
              className="h-8 bg-white/10 px-2.5 text-xs text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
              Exit
            </Button>
          </div>
        </div>
      )}

      {/* Untransformed Google Drive Embed Container (1:1 native touch coordinates) */}
      <div
        className={cn(
          "relative w-full overflow-hidden bg-black",
          isTheater
            ? "flex flex-1 flex-col items-center justify-center gap-4"
            : "aspect-video min-h-[220px] border-y border-white/10 shadow-2xl sm:min-h-0 sm:rounded-xl sm:border"
        )}
      >
        <div
          className={cn(
            "relative w-full bg-black",
            isTheater
              ? "aspect-video max-h-full landscape:aspect-auto landscape:h-full"
              : "h-full"
          )}
        >
          <iframe
            src={embedSrc}
            title={title}
            loading="eager"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen; web-share"
            allowFullScreen
            className="absolute inset-0 block h-full w-full border-0"
          />
        </div>
        {isTheater && (
          <p className="px-4 text-center text-xs text-zinc-400 landscape:hidden">
            Rotate your phone sideways for full-width video &amp; controls.
          </p>
        )}
      </div>

      {/* Inline Mobile-Friendly Action Bar */}
      {!isTheater && (
        <div className="flex flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-0">
          <p className="text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
            For full controls on mobile, tap{" "}
            <strong className="font-medium text-zinc-700 dark:text-zinc-200">
              Full Screen
            </strong>{" "}
            (rotates wide) or open in Google Drive.
          </p>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={enterTheater}
              className="h-9 text-xs sm:h-8"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Full Screen
            </Button>
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "h-9 text-xs sm:h-8"
              )}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open in Drive
            </a>
          </div>
        </div>
      )}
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

  // Always use Google Drive's official embedded player for Drive sources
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
