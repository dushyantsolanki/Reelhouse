import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import {
  getAvailableGenres,
  getContinueWatching,
  listMovies,
} from "@/lib/movies";
import { CatalogClient } from "@/components/user/catalog-client";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const [movies, genres, continueWatching] = await Promise.all([
    listMovies({ includeDrafts: false, userId: session.sub }),
    getAvailableGenres(),
    getContinueWatching(session.sub, 5),
  ]);

  return (
    <CatalogClient
      initialMovies={movies}
      genres={genres}
      continueWatching={continueWatching}
      isAuthenticated
    />
  );
}
