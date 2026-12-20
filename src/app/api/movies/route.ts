import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getAvailableGenres, listMovies } from "@/lib/movies";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { error: "Please sign in with an approved account to browse movies." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const genre = searchParams.get("genre") || undefined;
    const query = searchParams.get("q") || undefined;
    const sortParam = searchParams.get("sort");
    const sort =
      sortParam === "rating" ||
      sortParam === "views" ||
      sortParam === "title" ||
      sortParam === "year"
        ? sortParam
        : "newest";

    const [movies, genres] = await Promise.all([
      listMovies({
        includeDrafts: false,
        genre,
        query,
        sort,
        userId: session.sub,
      }),
      getAvailableGenres(),
    ]);

    return NextResponse.json({ movies, genres });
  } catch (error) {
    console.error("GET /api/movies error:", error);
    return NextResponse.json(
      { error: "Failed to load movies catalog." },
      { status: 500 }
    );
  }
}
