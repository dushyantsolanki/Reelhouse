import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  extractDriveConfirmUrlFromHtml,
  extractFilenameFromContentDisposition,
  getDriveDownloadUrl,
  getDriveLegacyDownloadUrl,
  resolveVideoMimeType,
} from "@/lib/drive";
import { getMovieById } from "@/lib/movies";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

interface CachedResolvedDriveUrl {
  url: string;
  cookie?: string;
  expiresAt: number;
}

const globalForDriveCache = globalThis as unknown as {
  __reelhouseDriveStreamCache?: Map<string, CachedResolvedDriveUrl>;
};

const CACHE_TTL_MS = 15 * 60 * 1000;

function getDriveCache(): Map<string, CachedResolvedDriveUrl> {
  if (!globalForDriveCache.__reelhouseDriveStreamCache) {
    globalForDriveCache.__reelhouseDriveStreamCache = new Map();
  }
  return globalForDriveCache.__reelhouseDriveStreamCache;
}

async function fetchDriveStream(
  fileId: string,
  rangeHeader: string | null,
  signal: AbortSignal,
  method: "GET" | "HEAD" = "GET"
): Promise<Response> {
  const cache = getDriveCache();
  const cached = cache.get(fileId);

  const buildHeaders = (cookie?: string) => {
    const h = new Headers({ "User-Agent": USER_AGENT });
    if (rangeHeader) h.set("Range", rangeHeader);
    if (cookie) h.set("Cookie", cookie);
    return h;
  };

  // Try cached resolved download URL first for instant seeking
  if (cached && cached.expiresAt > Date.now()) {
    const res = await fetch(cached.url, {
      method,
      headers: buildHeaders(cached.cookie),
      redirect: "follow",
      signal,
    });
    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    if ((res.ok || res.status === 206) && !contentType.includes("text/html")) {
      return res;
    }
    res.body?.cancel().catch(() => {});
    cache.delete(fileId);
  }

  const candidateUrls = [
    getDriveDownloadUrl(fileId),
    getDriveLegacyDownloadUrl(fileId),
  ];

  let lastResponse: Response | null = null;

  for (const url of candidateUrls) {
    const res = await fetch(url, {
      method,
      headers: buildHeaders(),
      redirect: "follow",
      signal,
    });
    lastResponse = res;

    const contentType = (res.headers.get("content-type") || "").toLowerCase();

    // Direct binary/video stream returned
    if ((res.ok || res.status === 206) && !contentType.includes("text/html")) {
      cache.set(fileId, {
        url: res.url || url,
        expiresAt: Date.now() + CACHE_TTL_MS,
      });
      return res;
    }

    // For HEAD requests encountering HTML interstitial, switch to GET so we can parse the confirm form
    if (method === "HEAD" && contentType.includes("text/html")) {
      continue;
    }

    // Google Drive returned a virus-scan confirmation page for large files
    if (contentType.includes("text/html")) {
      const html = await res.text();
      const confirmUrl = extractDriveConfirmUrlFromHtml(html, fileId);
      if (confirmUrl) {
        const setCookie = res.headers.get("set-cookie");
        const cookie = setCookie ? setCookie.split(";")[0] : undefined;
        const confirmRes = await fetch(confirmUrl, {
          method,
          headers: buildHeaders(cookie),
          redirect: "follow",
          signal,
        });
        const confirmType = (
          confirmRes.headers.get("content-type") || ""
        ).toLowerCase();
        if (
          (confirmRes.ok || confirmRes.status === 206) &&
          !confirmType.includes("text/html")
        ) {
          cache.set(fileId, {
            url: confirmRes.url || confirmUrl,
            cookie,
            expiresAt: Date.now() + CACHE_TTL_MS,
          });
          return confirmRes;
        }
        lastResponse = confirmRes;
      }
    }
  }

  return (
    lastResponse ??
    new Response("Unable to reach Google Drive stream", { status: 502 })
  );
}

async function handleStream(
  request: Request,
  context: { params: Promise<{ id: string }> },
  method: "GET" | "HEAD"
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { error: "Authentication with an approved account is required to stream." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const movie = await getMovieById(id, {
      includeDrafts: session.role === "admin",
    });

    if (!movie) {
      return NextResponse.json({ error: "Movie not found." }, { status: 404 });
    }

    // Direct HTTPS video URLs redirect straight to CDN for zero proxy overhead
    if (movie.sourceType === "direct") {
      return NextResponse.redirect(movie.driveUrl, 302);
    }

    if (!movie.driveFileId) {
      return NextResponse.json(
        { error: "Invalid Google Drive file identifier." },
        { status: 400 }
      );
    }

    const rangeHeader = request.headers.get("range");
    const upstream = await fetchDriveStream(
      movie.driveFileId,
      rangeHeader,
      request.signal,
      method
    );

    const upstreamType = (
      upstream.headers.get("content-type") || ""
    ).toLowerCase();

    if (!upstream.ok && upstream.status !== 206) {
      return NextResponse.json(
        {
          error:
            "Google Drive denied or throttled this video stream. Verify the link is shared as 'Anyone with the link' or switch to the Drive Embed player.",
          code: "DRIVE_STREAM_ERROR",
          status: upstream.status,
        },
        { status: 502 }
      );
    }

    if (upstreamType.includes("text/html")) {
      return NextResponse.json(
        {
          error:
            "Google Drive returned a warning or permission page instead of a video stream. Ensure file access is 'Anyone with the link' or use the Drive Embed player.",
          code: "DRIVE_HTML_INTERSTITIAL",
        },
        { status: 502 }
      );
    }

    const filename = extractFilenameFromContentDisposition(
      upstream.headers.get("content-disposition")
    );
    const safeType = resolveVideoMimeType(upstreamType, filename);

    const responseHeaders = new Headers();
    responseHeaders.set("Content-Type", safeType);
    responseHeaders.set("Content-Disposition", "inline");
    responseHeaders.set("Accept-Ranges", "bytes");
    responseHeaders.set("Cache-Control", "private, max-age=0, no-store");
    responseHeaders.set("X-Content-Type-Options", "nosniff");
    if (filename) {
      responseHeaders.set("X-Reelhouse-Filename", encodeURIComponent(filename));
    }

    const contentLength = upstream.headers.get("content-length");
    if (contentLength) {
      responseHeaders.set("Content-Length", contentLength);
    }

    const contentRange = upstream.headers.get("content-range");
    if (contentRange) {
      responseHeaders.set("Content-Range", contentRange);
    }

    return new Response(method === "HEAD" ? null : upstream.body, {
      status: upstream.status === 206 ? 206 : 200,
      headers: responseHeaders,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return new Response(null, { status: 499 });
    }
    console.error(`${method} /api/stream/[id] error:`, error);
    return NextResponse.json(
      { error: "Stream proxy failed unexpectedly." },
      { status: 500 }
    );
  }
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return handleStream(request, context, "GET");
}

export async function HEAD(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return handleStream(request, context, "HEAD");
}
