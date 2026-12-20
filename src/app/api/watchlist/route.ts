import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getCollections } from "@/lib/db";
import { getUserWatchlist } from "@/lib/movies";
import { watchlistToggleSchema } from "@/lib/validation";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  const movies = await getUserWatchlist(session.sub);
  return NextResponse.json({ movies });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: "Please sign in to manage your watchlist." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = watchlistToggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid movie ID." }, { status: 400 });
    }

    const { movies, watchlist } = await getCollections();
    const existing = await watchlist.findOne({
      userId: session.sub,
      movieId: parsed.data.movieId,
    });

    if (existing) {
      await watchlist.deleteOne({
        userId: session.sub,
        movieId: parsed.data.movieId,
      });
      return NextResponse.json({ inWatchlist: false });
    }

    const movieDoc = await movies.findOne({
      _id: parsed.data.movieId,
      isPublished: true,
    });
    if (!movieDoc) {
      return NextResponse.json({ error: "Movie not found." }, { status: 404 });
    }

    await watchlist.updateOne(
      { userId: session.sub, movieId: parsed.data.movieId },
      {
        $setOnInsert: {
          userId: session.sub,
          movieId: parsed.data.movieId,
          createdAt: new Date().toISOString(),
        },
      },
      { upsert: true }
    );
    return NextResponse.json({ inWatchlist: true });
  } catch (error) {
    console.error("POST /api/watchlist error:", error);
    return NextResponse.json(
      { error: "Unable to update watchlist." },
      { status: 500 }
    );
  }
}
