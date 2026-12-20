import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getCollections, type MovieDoc } from "@/lib/db";
import { parseMovieSource } from "@/lib/drive";
import { getMovieById } from "@/lib/movies";
import { moviePatchSchema } from "@/lib/validation";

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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  try {
    const { id } = await context.params;
    const existing = await getMovieById(id, { includeDrafts: true });
    if (!existing) {
      return NextResponse.json({ error: "Movie not found." }, { status: 404 });
    }

    const body = await request.json();
    const parsed = moviePatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const setFields: Partial<MovieDoc> = {
      updatedAt: new Date().toISOString(),
    };

    if (data.title !== undefined) setFields.title = data.title;
    if (data.synopsis !== undefined) setFields.synopsis = data.synopsis;
    if (data.driveUrl !== undefined) {
      const source = parseMovieSource(data.driveUrl);
      if (!source) {
        return NextResponse.json(
          { error: "Invalid Google Drive link or video URL." },
          { status: 400 }
        );
      }
      setFields.driveUrl = source.normalizedUrl;
      setFields.driveFileId = source.driveFileId;
      setFields.sourceType = source.sourceType;
      if (data.posterUrl === undefined && !existing.posterUrl && source.thumbnailUrl) {
        setFields.posterUrl = source.thumbnailUrl;
      }
    }
    if (data.posterUrl !== undefined) setFields.posterUrl = data.posterUrl;
    if (data.backdropUrl !== undefined) setFields.backdropUrl = data.backdropUrl;
    if (data.releaseYear !== undefined) setFields.releaseYear = data.releaseYear;
    if (data.durationMinutes !== undefined) {
      setFields.durationMinutes = data.durationMinutes;
    }
    if (data.genre !== undefined) setFields.genre = data.genre;
    if (data.rating !== undefined) setFields.rating = data.rating;
    if (data.quality !== undefined) setFields.quality = data.quality;
    if (data.language !== undefined) setFields.language = data.language;
    if (data.director !== undefined) setFields.director = data.director;
    if (data.castList !== undefined) setFields.castList = data.castList;
    if (data.isFeatured !== undefined) {
      setFields.isFeatured = Boolean(data.isFeatured);
    }
    if (data.isPublished !== undefined) {
      setFields.isPublished = Boolean(data.isPublished);
    }

    const { movies } = await getCollections();
    await movies.updateOne({ _id: existing.id }, { $set: setFields });

    const updated = await getMovieById(existing.id, { includeDrafts: true });
    return NextResponse.json({ movie: updated });
  } catch (error) {
    console.error("PATCH /api/admin/movies/[id] error:", error);
    return NextResponse.json(
      { error: "Unable to update movie." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  try {
    const { id } = await context.params;
    const { movies, watchlist, watchProgress } = await getCollections();
    await Promise.all([
      movies.deleteOne({ _id: id }),
      watchlist.deleteMany({ movieId: id }),
      watchProgress.deleteMany({ movieId: id }),
    ]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/movies/[id] error:", error);
    return NextResponse.json(
      { error: "Unable to delete movie." },
      { status: 500 }
    );
  }
}
