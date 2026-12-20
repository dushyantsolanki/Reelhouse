"use client";

import React from "react";

interface GoogleDriveVideoProps {
  fileId: string;
  title?: string;
  className?: string;
}

export default function GoogleDriveVideo({
  fileId,
  title = "Google Drive Video",
  className = "",
}: GoogleDriveVideoProps) {
  if (!fileId.trim()) {
    return null;
  }

  const embedUrl = `https://drive.google.com/file/d/${encodeURIComponent(
    fileId.trim()
  )}/preview`;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-white/10 bg-black shadow-2xl ${className}`}
      style={{ aspectRatio: "16 / 9" }}
    >
      <iframe
        src={embedUrl}
        title={title}
        className="absolute inset-0 h-full w-full border-0"
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
        loading="eager"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
}
