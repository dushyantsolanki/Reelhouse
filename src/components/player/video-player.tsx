"use client";

import * as React from "react";
import { ExternalLink, Maximize2, Play, X } from "lucide-react";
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
  poster,
  driveFileId,
}: {
  title: string;
  poster?: string;
  driveFileId: string;
}) {
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const [hasStarted, setHasStarted] = React.useState(false);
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
        unlockOrientation();
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      }
    };
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        unlockOrientation();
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

  const enterTheaterAndPlay = async () => {
    setHasStarted(true);
    setIsTheater(true);
    await requestElementFullscreen(wrapperRef.current);
  };

  const exitTheater = async () => {
    setIsTheater(false);
    unlockOrientation();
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
        {hasStarted ? (
          <>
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
          </>
        ) : (
          /* One-tap launcher so playing ALWAYS enters full screen automatically */
          <button
            type="button"
            onClick={enterTheaterAndPlay}
            aria-label={`Play ${title} in full screen`}
            className="group relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-zinc-950 text-white cursor-pointer"
          >
            {poster && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={poster}
                alt={title}
                className="absolute inset-0 h-full w-full object-cover opacity-55 transition-transform duration-500 group-hover:scale-105"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/45" />
            <div className="relative z-10 flex flex-col items-center gap-3 px-4 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full border border-amber-300/60 bg-amber-500 text-zinc-950 shadow-[0_0_36px_rgba(245,158,11,0.55)] transition-transform duration-200 group-hover:scale-110 group-active:scale-95 sm:h-20 sm:w-20">
                <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" />
              </span>
              <span className="rounded-full border border-white/15 bg-black/55 px-3 py-1 text-xs font-medium text-zinc-100 backdrop-blur-sm">
                Tap to Play in Full Screen
              </span>
            </div>
          </button>
        )}
      </div>

      {/* Inline Mobile-Friendly Action Bar */}
      {!isTheater && (
        <div className="flex flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-0">
          <p className="text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
            Playing opens automatically in{" "}
            <strong className="font-medium text-zinc-700 dark:text-zinc-200">
              Full Screen
            </strong>{" "}
            (rotates wide on mobile).
          </p>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={enterTheaterAndPlay}
              className="h-9 text-xs sm:h-8"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              {hasStarted ? "Full Screen" : "Play Full Screen"}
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
    return (
      <GoogleDriveEmbed
        title={title}
        poster={poster}
        driveFileId={driveFileId}
      />
    );
  }

  // Native browser video element for direct HTTPS MP4 URLs (auto fullscreen on play)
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
