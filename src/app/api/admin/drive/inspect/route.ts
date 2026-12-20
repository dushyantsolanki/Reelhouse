import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  extractTotalSizeFromContentRange,
  parseMovieSource,
} from "@/lib/drive";
import { driveInspectSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = driveInspectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid link." },
        { status: 400 }
      );
    }

    const source = parseMovieSource(parsed.data.url);
    if (!source) {
      return NextResponse.json(
        {
          error:
            "Could not parse a Google Drive file ID or valid HTTPS video URL from that input.",
        },
        { status: 400 }
      );
    }

    let reachable = false;
    let contentType: string | null = null;
    let fileSizeBytes: number | null = null;
    let note = "";

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);

    try {
      const probe = await fetch(source.downloadUrl, {
        method: "GET",
        headers: {
          Range: "bytes=0-1",
          "User-Agent": "Mozilla/5.0 (compatible; ReelhouseProbe/1.0)",
        },
        redirect: "follow",
        signal: controller.signal,
      });

      contentType = probe.headers.get("content-type");
      fileSizeBytes =
        extractTotalSizeFromContentRange(probe.headers.get("content-range")) ??
        (probe.headers.get("content-length")
          ? Number(probe.headers.get("content-length"))
          : null);

      const lowerType = (contentType || "").toLowerCase();
      if (probe.ok || probe.status === 206) {
        if (lowerType.includes("text/html")) {
          reachable = true;
          note =
            source.sourceType === "gdrive"
              ? "Drive returned an interstitial page (normal for large files >100MB). Proxy will attempt confirm-token bypass, and Drive Embed player is also available."
              : "URL returned HTML rather than a direct video file.";
        } else {
          reachable = true;
          note =
            source.sourceType === "gdrive"
              ? "Direct Google Drive video stream is accessible with Range support."
              : "Direct video stream responded successfully.";
        }
      } else {
        note = `Upstream responded with HTTP ${probe.status}. Ensure Google Drive sharing is set to "Anyone with the link".`;
      }
      // Cancel body download immediately
      probe.body?.cancel().catch(() => {});
    } catch {
      note =
        "Link parsed successfully, but live network reachability check timed out. You can still save and test via the player or Drive Embed fallback.";
    } finally {
      clearTimeout(timer);
    }

    return NextResponse.json({
      ...source,
      reachable,
      contentType,
      fileSizeBytes,
      note,
    });
  } catch (error) {
    console.error("POST /api/admin/drive/inspect error:", error);
    return NextResponse.json(
      { error: "Unable to inspect link." },
      { status: 500 }
    );
  }
}
