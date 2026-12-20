import { listMovies } from "@/lib/movies";
import { MoviesManager } from "@/components/admin/movies-manager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Manage Movies",
};

export default async function AdminMoviesPage() {
  const movies = await listMovies({ includeDrafts: true, sort: "newest" });
  return <MoviesManager initialMovies={movies} />;
}
