import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  extractDriveConfirmUrlFromHtml,
  getDriveDownloadUrl,
  getDriveLegacyDownloadUrl,
} from "@/lib/drive";
import { getMovieById } from "@/lib/movies";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function fetchDriveStream(
  fileId: string,
  rangeHeader: string | null,
  signal: AbortSignal
): Promise<Response> {
  const upstreamHeaders = new Headers({
    "User-Agent":
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  });
  if (rangeHeader) {
    upstreamHeaders.set("Range", rangeHeader);
  }

  const candidateUrls = [
    getDriveDownloadUrl(fileId),
    getDriveLegacyDownloadUrl(fileId),
  ];

  let lastResponse: Response | null = null;

  for (const url of candidateUrls) {
    const res = await fetch(url, {
      method: "GET",
      headers: upstreamHeaders,
      redirect: "follow",
      signal,
    });
    lastResponse = res;

    const contentType = (res.headers.get("content-type") || "").toLowerCase();

    // Direct binary/video stream returned
    if (!contentType.includes("text/html")) {
      return res;
    }

    // Google Drive returned a virus-scan confirmation page for large files
    const html = await res.text();
    const confirmUrl = extractDriveConfirmUrlFromHtml(html, fileId);
    if (confirmUrl) {
      const setCookie = res.headers.get("set-cookie");
      const retryHeaders = new Headers(upstreamHeaders);
      if (setCookie) {
        retryHeaders.set("Cookie", setCookie.split(";")[0]);
      }
      const confirmRes = await fetch(confirmUrl, {
        method: "GET",
        headers: retryHeaders,
        redirect: "follow",
        signal,
      });
      const confirmType = (
        confirmRes.headers.get("content-type") || ""
      ).toLowerCase();
      if (!confirmType.includes("text/html")) {
        return confirmRes;
      }
      lastResponse = confirmRes;
    }
  }

  return (
    lastResponse ??
    new Response("Unable to reach Google Drive stream", { status: 502 })
  );
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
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
      request.signal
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

    const responseHeaders = new Headers();
    const safeType =
      upstreamType && upstreamType !== "application/octet-stream"
        ? upstreamType
        : "video/mp4";
    responseHeaders.set("Content-Type", safeType);
    responseHeaders.set("Accept-Ranges", "bytes");
    responseHeaders.set("Cache-Control", "private, max-age=0, no-store");
    responseHeaders.set("X-Content-Type-Options", "nosniff");

    const contentLength = upstream.headers.get("content-length");
    if (contentLength) {
      responseHeaders.set("Content-Length", contentLength);
    }

    const contentRange = upstream.headers.get("content-range");
    if (contentRange) {
      responseHeaders.set("Content-Range", contentRange);
    }

    return new Response(upstream.body, {
      status: upstream.status === 206 ? 206 : 200,
      headers: responseHeaders,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return new Response(null, { status: 499 });
    }
    console.error("GET /api/stream/[id] error:", error);
    return NextResponse.json(
      { error: "Stream proxy failed unexpectedly." },
      { status: 500 }
    );
  }
}
