import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getMovieById, listMovies } from "@/lib/movies";
import { WatchClient } from "@/components/user/watch-client";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return { title: "Sign In Required" };
  const movie = await getMovieById(id, { includeDrafts: session.role === "admin" });
  if (!movie) return { title: "Movie Not Found" };
  return {
    title: movie.title,
    description: movie.synopsis.slice(0, 160),
  };
}

export default async function WatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session) {
    redirect(`/login?next=${encodeURIComponent(`/watch/${id}`)}`);
  }

  const movie = await getMovieById(id, {
    includeDrafts: session.role === "admin",
    userId: session.sub,
  });

  if (!movie) {
    notFound();
  }

  const allMovies = await listMovies({
    includeDrafts: false,
    userId: session.sub,
  });

  const related = allMovies
    .filter((m) => m.id !== movie.id)
    .sort((a, b) => {
      const aMatch = a.genre === movie.genre ? 1 : 0;
      const bMatch = b.genre === movie.genre ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
      return b.rating - a.rating;
    })
    .slice(0, 5);

  return (
    <WatchClient
      movie={movie}
      relatedMovies={related}
      isAuthenticated
    />
  );
}
