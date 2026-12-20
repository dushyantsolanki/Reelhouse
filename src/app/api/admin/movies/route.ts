import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getCollections } from "@/lib/db";
import { parseMovieSource } from "@/lib/drive";
import { getMovieById, listMovies } from "@/lib/movies";
import { slugify } from "@/lib/utils";
import { movieInputSchema } from "@/lib/validation";

async function requireAdmin() {
  const session = await getSession();
  if (!session) {
    return {
      error: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
    };
  }
  if (session.role !== "admin") {
    return {
      error: NextResponse.json({ error: "Admin access required." }, { status: 403 }),
    };
  }
  return { session };
}

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") || undefined;
  const genre = searchParams.get("genre") || undefined;
  const movies = await listMovies({
    includeDrafts: true,
    query,
    genre,
    sort: "newest",
  });
  return NextResponse.json({ movies });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  try {
    const body = await request.json();
    const parsed = movieInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid movie payload." },
        { status: 400 }
      );
    }

    const source = parseMovieSource(parsed.data.driveUrl);
    if (!source) {
      return NextResponse.json(
        { error: "Enter a valid Google Drive link, file ID, or HTTPS video URL." },
        { status: 400 }
      );
    }

    const { movies } = await getCollections();
    const baseSlug = slugify(parsed.data.title) || "movie";
    const slugExists = await movies.findOne({ slug: baseSlug });
    const finalSlug = slugExists
      ? `${baseSlug}-${crypto.randomBytes(2).toString("hex")}`
      : baseSlug;

    const id = crypto.randomUUID();
    const posterUrl =
      parsed.data.posterUrl.trim() ||
      source.thumbnailUrl ||
      "/posters/sintel.jpg";
    const backdropUrl = parsed.data.backdropUrl.trim() || posterUrl;
    const now = new Date().toISOString();

    await movies.insertOne({
      _id: id,
      slug: finalSlug,
      title: parsed.data.title,
      synopsis: parsed.data.synopsis,
      driveUrl: source.normalizedUrl,
      driveFileId: source.driveFileId,
      sourceType: source.sourceType,
      posterUrl,
      backdropUrl,
      releaseYear: parsed.data.releaseYear,
      durationMinutes: parsed.data.durationMinutes,
      genre: parsed.data.genre,
      rating: parsed.data.rating,
      quality: parsed.data.quality,
      language: parsed.data.language,
      director: parsed.data.director,
      castList: parsed.data.castList,
      isFeatured: Boolean(parsed.data.isFeatured),
      isPublished: Boolean(parsed.data.isPublished),
      viewsCount: 0,
      createdAt: now,
      updatedAt: now,
    });

    const created = await getMovieById(id, { includeDrafts: true });
    return NextResponse.json({ movie: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/movies error:", error);
    return NextResponse.json(
      { error: "Unable to create movie." },
      { status: 500 }
    );
  }
}
