"use client";

import * as React from "react";
import { ExternalLink, Maximize2, Minimize2, X } from "lucide-react";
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

interface SafariVideoElement extends HTMLVideoElement {
  webkitEnterFullscreen?: () => void;
}

async function requestElementFullscreen(el: HTMLElement | null) {
  if (!el?.requestFullscreen) return false;
  try {
    await el.requestFullscreen();
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (o: string) => Promise<void>;
    };
    await orientation?.lock?.("landscape");
    return true;
  } catch {
    return false;
  }
}

function unlockOrientation() {
  try {
    screen.orientation?.unlock?.();
  } catch {
    // ignore unsupported orientation unlock
  }
}

function GoogleDriveEmbed({
  title,
  driveFileId,
}: {
  title: string;
  driveFileId: string;
}) {
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  // Open immediately in full-viewport Theater mode with zero extra click needed
  const [isTheater, setIsTheater] = React.useState(true);
  const [isOsFullscreen, setIsOsFullscreen] = React.useState(false);

  const embedSrc = `https://drive.google.com/file/d/${encodeURIComponent(
    driveFileId
  )}/preview`;
  const externalUrl = `https://drive.google.com/file/d/${encodeURIComponent(
    driveFileId
  )}/view`;

  React.useEffect(() => {
    const onFsChange = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsOsFullscreen(fs);
      if (!fs) unlockOrientation();
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Lock background scroll & handle Escape while Theater mode is active
  React.useEffect(() => {
    if (!isTheater) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsTheater(false);
        unlockOrientation();
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isTheater]);

  const toggleOsFullscreen = async () => {
    if (document.fullscreenElement) {
      unlockOrientation();
      await document.exitFullscreen().catch(() => {});
      return;
    }
    setIsTheater(true);
    await requestElementFullscreen(wrapperRef.current);
  };

  const exitTheater = async () => {
    setIsTheater(false);
    unlockOrientation();
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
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
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={toggleOsFullscreen}
              title={isOsFullscreen ? "Exit fullscreen" : "Full screen & rotate"}
              className="h-8 border-white/15 bg-zinc-900 px-2.5 text-xs text-zinc-100 hover:bg-zinc-800"
            >
              {isOsFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {isOsFullscreen ? "Window" : "Full Screen"}
              </span>
            </Button>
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

      {/* Inline Action Bar (visible after exiting Theater) */}
      {!isTheater && (
        <div className="flex flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-0">
          <p className="text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
            Playing via Google Drive Embed.
          </p>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={toggleOsFullscreen}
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
  const videoRef = React.useRef<SafariVideoElement>(null);
  const lastSavedRef = React.useRef(0);
  const autoFsRef = React.useRef(false);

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
        onPlay={(e) => {
          if (autoFsRef.current) return;
          autoFsRef.current = true;
          const v = e.currentTarget as SafariVideoElement;
          if (!document.fullscreenElement) {
            requestElementFullscreen(v).then((entered) => {
              if (!entered) {
                v.webkitEnterFullscreen?.();
              }
            });
          }
        }}
        onEnded={() => {
          autoFsRef.current = false;
          unlockOrientation();
        }}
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
