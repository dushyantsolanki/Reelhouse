import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getMovieById, incrementMovieViews } from "@/lib/movies";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { error: "Please sign in with an approved account to view this movie." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const includeDrafts = session.role === "admin";
    const movie = await getMovieById(id, {
      includeDrafts,
      userId: session.sub,
    });

    if (!movie) {
      return NextResponse.json({ error: "Movie not found." }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    if (searchParams.get("track") === "1") {
      await incrementMovieViews(movie.id);
      movie.viewsCount += 1;
    }

    return NextResponse.json({ movie });
  } catch (error) {
    console.error("GET /api/movies/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch movie." },
      { status: 500 }
    );
  }
}
