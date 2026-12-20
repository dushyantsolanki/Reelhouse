export interface ParsedMediaSource {
  sourceType: "gdrive" | "direct";
  driveFileId: string | null;
  normalizedUrl: string;
  embedUrl: string | null;
  thumbnailUrl: string | null;
  downloadUrl: string;
}

const DRIVE_ID_REGEX = /^[a-zA-Z0-9_-]{15,80}$/;

/**
 * Extracts a Google Drive file ID from common sharing URL formats or raw IDs.
 */
export function extractGoogleDriveFileId(input: string): string | null {
  const value = input.trim();
  if (!value) return null;

  // Raw file ID
  if (DRIVE_ID_REGEX.test(value) && !value.includes(".")) {
    return value;
  }

  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const isGoogleHost =
      host === "drive.google.com" ||
      host === "docs.google.com" ||
      host === "drive.usercontent.google.com";

    if (!isGoogleHost) return null;

    // Pattern: /file/d/<FILE_ID>/view or /preview or /edit
    const fileMatch = url.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileMatch?.[1] && DRIVE_ID_REGEX.test(fileMatch[1])) {
      return fileMatch[1];
    }

    // Pattern: /d/<FILE_ID>/...
    const dMatch = url.pathname.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (dMatch?.[1] && DRIVE_ID_REGEX.test(dMatch[1])) {
      return dMatch[1];
    }

    // Pattern: ?id=<FILE_ID>
    const idParam = url.searchParams.get("id");
    if (idParam && DRIVE_ID_REGEX.test(idParam)) {
      return idParam;
    }

    return null;
  } catch {
    return null;
  }
}

export function getDriveDownloadUrl(fileId: string): string {
  const apiKey = process.env.GOOGLE_DRIVE_API_KEY?.trim();
  if (apiKey) {
    return `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&key=${encodeURIComponent(apiKey)}`;
  }
  return `https://drive.usercontent.google.com/download?id=${encodeURIComponent(fileId)}&export=download&confirm=t`;
}

export function getDriveLegacyDownloadUrl(fileId: string): string {
  return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}&confirm=t`;
}

export function getDrivePreviewUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview`;
}

export function getDriveThumbnailUrl(fileId: string, width = 1200): string {
  return `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w${width}`;
}

export function isPrivateOrUnsafeHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "0.0.0.0" ||
    lower === "::1" ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }
  // Block obvious private IPv4 ranges
  const ipv4 = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Parses either a Google Drive link/ID or a direct HTTPS video URL.
 */
export function parseMovieSource(input: string): ParsedMediaSource | null {
  const value = input.trim();
  if (!value) return null;

  const driveId = extractGoogleDriveFileId(value);
  if (driveId) {
    return {
      sourceType: "gdrive",
      driveFileId: driveId,
      normalizedUrl: `https://drive.google.com/file/d/${driveId}/view`,
      embedUrl: getDrivePreviewUrl(driveId),
      thumbnailUrl: getDriveThumbnailUrl(driveId),
      downloadUrl: getDriveDownloadUrl(driveId),
    };
  }

  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    if (isPrivateOrUnsafeHost(parsed.hostname)) {
      return null;
    }
    return {
      sourceType: "direct",
      driveFileId: null,
      normalizedUrl: parsed.toString(),
      embedUrl: null,
      thumbnailUrl: null,
      downloadUrl: parsed.toString(),
    };
  } catch {
    return null;
  }
}

/**
 * Extracts Google Drive virus-scan confirmation URL from HTML interstitial response.
 */
export function extractDriveConfirmUrlFromHtml(html: string, fileId: string): string | null {
  // New drive.usercontent.google.com form pattern
  const actionMatch = html.match(/action="([^"]*drive\.usercontent\.google\.com\/download[^"]*)"/i);
  const confirmMatch = html.match(/name="confirm"\s+value="([^"]+)"/i);
  const uuidMatch = html.match(/name="uuid"\s+value="([^"]+)"/i);
  const atMatch = html.match(/name="at"\s+value="([^"]+)"/i);

  if (confirmMatch?.[1]) {
    const base = actionMatch?.[1]?.replace(/&amp;/g, "&") || "https://drive.usercontent.google.com/download";
    const url = new URL(base);
    url.searchParams.set("id", fileId);
    url.searchParams.set("export", "download");
    url.searchParams.set("confirm", confirmMatch[1]);
    if (uuidMatch?.[1]) url.searchParams.set("uuid", uuidMatch[1]);
    if (atMatch?.[1]) url.searchParams.set("at", atMatch[1]);
    return url.toString();
  }

  const hrefMatch = html.match(/href="(\/uc\?export=download[^"]+)"/i);
  if (hrefMatch?.[1]) {
    return `https://drive.google.com${hrefMatch[1].replace(/&amp;/g, "&")}`;
  }

  return null;
}

export function extractTotalSizeFromContentRange(header: string | null): number | null {
  if (!header) return null;
  const match = header.match(/\/(\d+)$/);
  if (!match?.[1]) return null;
  const size = Number(match[1]);
  return Number.isFinite(size) && size > 0 ? size : null;
}

/**
 * Extracts filename from an HTTP Content-Disposition header (supports filename* and filename).
 */
export function extractFilenameFromContentDisposition(
  header: string | null
): string | null {
  if (!header) return null;
  const utf8Match = header.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim().replace(/^["']|["']$/g, ""));
    } catch {
      return utf8Match[1].trim().replace(/^["']|["']$/g, "");
    }
  }
  const plainMatch = header.match(/filename\s*=\s*("?)([^";]+)\1/i);
  if (plainMatch?.[2]) {
    return plainMatch[2].trim();
  }
  return null;
}

/**
 * Resolves an accurate browser-playable video MIME type from upstream header and filename.
 */
export function resolveVideoMimeType(
  upstreamContentType: string | null,
  filename: string | null
): string {
  const cleanType = (upstreamContentType || "").split(";")[0].trim().toLowerCase();
  if (cleanType.startsWith("video/")) {
    return cleanType;
  }

  const lowerName = (filename || "").toLowerCase();
  if (lowerName.endsWith(".mkv")) return "video/x-matroska";
  if (lowerName.endsWith(".webm")) return "video/webm";
  if (lowerName.endsWith(".mov")) return "video/quicktime";
  if (lowerName.endsWith(".ogv") || lowerName.endsWith(".ogg")) return "video/ogg";
  if (lowerName.endsWith(".m4v") || lowerName.endsWith(".mp4")) return "video/mp4";
  if (lowerName.endsWith(".avi")) return "video/x-msvideo";

  return "video/mp4";
}
