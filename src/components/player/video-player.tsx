"use client";

import * as React from "react";
import { Video, VideoPlayer, VideoSkin } from "@videojs/react/video";
import "@videojs/react/video/skin.css";
import { AlertTriangle, ExternalLink, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatSeconds } from "@/lib/utils";

interface ReelhouseVideoPlayerProps {
  movieId: string;
  title: string;
  src: string;
  poster?: string;
  sourceType: "gdrive" | "direct";
  driveFileId: string | null;
  initialPositionSeconds?: number;
  isAuthenticated: boolean;
  playerMode: "videojs" | "embed";
  onSwitchMode: (mode: "videojs" | "embed") => void;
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
  playerMode,
  onSwitchMode,
}: ReelhouseVideoPlayerProps) {
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const [streamError, setStreamError] = React.useState<string | null>(null);
  const [showResumeBanner, setShowResumeBanner] = React.useState(
    initialPositionSeconds > 10
  );
  const restoredRef = React.useRef(false);
  const lastSavedRef = React.useRef(0);

  // Attach listeners to the underlying <video> element inside @videojs/react
  React.useEffect(() => {
    if (playerMode !== "videojs") return;

    const container = wrapperRef.current;
    if (!container) return;

    const bind = () => {
      const videoEl = container.querySelector("video");
      if (!videoEl) return null;

      const handleError = () => {
        setStreamError(
          sourceType === "gdrive"
            ? "Google Drive could not stream directly (it may be private, rate-limited, or over quota). Try switching to the Drive Embed Player below."
            : "The video stream failed to load or was interrupted."
        );
      };

      const handleLoaded = () => {
        setStreamError(null);
      };

      const handleTimeUpdate = () => {
        if (!isAuthenticated) return;
        const now = Date.now();
        if (now - lastSavedRef.current < 5000) return;
        const pos = videoEl.currentTime;
        const dur = videoEl.duration;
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
      };

      videoEl.addEventListener("error", handleError);
      videoEl.addEventListener("loadedmetadata", handleLoaded);
      videoEl.addEventListener("timeupdate", handleTimeUpdate);

      return () => {
        videoEl.removeEventListener("error", handleError);
        videoEl.removeEventListener("loadedmetadata", handleLoaded);
        videoEl.removeEventListener("timeupdate", handleTimeUpdate);
      };
    };

    let cleanup = bind();
    const observer = new MutationObserver(() => {
      if (!cleanup) {
        cleanup = bind();
      }
    });
    observer.observe(container, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      cleanup?.();
    };
  }, [movieId, isAuthenticated, playerMode, sourceType]);

  const handleResume = () => {
    const videoEl = wrapperRef.current?.querySelector("video");
    if (videoEl && initialPositionSeconds > 0 && !restoredRef.current) {
      videoEl.currentTime = initialPositionSeconds;
      restoredRef.current = true;
      videoEl.play().catch(() => {});
    }
    setShowResumeBanner(false);
  };

  if (playerMode === "embed" && driveFileId) {
    const embedSrc = `https://drive.google.com/file/d/${encodeURIComponent(
      driveFileId
    )}/preview`;
    return (
      <div className="relative overflow-hidden rounded-xl border border-white/10 bg-black shadow-2xl">
        <div className="aspect-video w-full">
          <iframe
            src={embedSrc}
            title={title}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </div>
      </div>
    );
  }

  return (
    <div ref={wrapperRef} className="space-y-3">
      <div className="reelhouse-player relative overflow-hidden rounded-xl border border-white/10 bg-black shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
        <VideoPlayer title={title} poster={poster}>
          <VideoSkin className="aspect-video w-full bg-black">
            <Video
              src={src}
              playsInline
              preload="metadata"
              className="h-full w-full object-contain"
            />
          </VideoSkin>
        </VideoPlayer>

        {showResumeBanner && (
          <div className="absolute left-4 top-4 z-20 flex flex-wrap items-center gap-2.5 rounded-lg border border-amber-500/35 bg-zinc-950/95 px-3.5 py-2 text-xs text-zinc-100 shadow-xl backdrop-blur-md">
            <span>
              Resume from{" "}
              <strong className="font-mono text-amber-300">
                {formatSeconds(initialPositionSeconds)}
              </strong>
              ?
            </span>
            <Button size="sm" className="h-6 px-2.5 text-[11px]" onClick={handleResume}>
              Resume
            </Button>
            <button
              type="button"
              onClick={() => setShowResumeBanner(false)}
              className="text-zinc-400 hover:text-white cursor-pointer"
            >
              Start over
            </button>
          </div>
        )}

        {streamError && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-zinc-950/95 p-6 text-center backdrop-blur-md">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-300">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-white">
              Playback Stream Interrupted
            </h3>
            <p className="mt-1.5 max-w-md text-xs text-zinc-400 leading-relaxed">
              {streamError}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {sourceType === "gdrive" && driveFileId && (
                <Button
                  size="sm"
                  onClick={() => {
                  setStreamError(null);
                  onSwitchMode("embed");
                }}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Switch to Drive Embed Player
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setStreamError(null);
                  const videoEl = wrapperRef.current?.querySelector("video");
                  videoEl?.load();
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Stream
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
