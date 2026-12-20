import type { Filter, Sort } from "mongodb";
import { getCollections, type MovieDoc } from "./db";
import type {
  AdminStats,
  AdminUserRow,
  MovieRecord,
  MovieWithUserState,
  WatchProgressRecord,
} from "./types";

function mapMovieDoc(doc: MovieDoc): MovieRecord {
  return {
    id: doc._id,
    slug: doc.slug,
    title: doc.title,
    synopsis: doc.synopsis,
    driveUrl: doc.driveUrl,
    driveFileId: doc.driveFileId ?? null,
    sourceType: doc.sourceType === "direct" ? "direct" : "gdrive",
    posterUrl: doc.posterUrl || "",
    backdropUrl: doc.backdropUrl || "",
    releaseYear: Number(doc.releaseYear || 2025),
    durationMinutes: Number(doc.durationMinutes || 90),
    genre: doc.genre || "Drama",
    rating: Number(doc.rating || 0),
    quality: doc.quality || "1080p HD",
    language: doc.language || "English",
    director: doc.director || "",
    castList: doc.castList || "",
    isFeatured: Boolean(doc.isFeatured),
    isPublished: Boolean(doc.isPublished),
    viewsCount: Number(doc.viewsCount || 0),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function listMovies(
  options: {
    includeDrafts?: boolean;
    genre?: string;
    query?: string;
    sort?: "newest" | "rating" | "views" | "title" | "year";
    userId?: string | null;
  } = {}
): Promise<MovieWithUserState[]> {
  const { movies: movieCol, watchlist, watchProgress } = await getCollections();
  const filter: Filter<MovieDoc> = {};

  if (!options.includeDrafts) {
    filter.isPublished = true;
  }

  if (options.genre && options.genre.toLowerCase() !== "all") {
    filter.genre = {
      $regex: `^${escapeRegex(options.genre.trim())}$`,
      $options: "i",
    };
  }

  if (options.query && options.query.trim()) {
    const regex = new RegExp(escapeRegex(options.query.trim()), "i");
    filter.$or = [
      { title: regex },
      { synopsis: regex },
      { director: regex },
      { genre: regex },
      { castList: regex },
    ];
  }

  let sort: Sort = { isFeatured: -1, createdAt: -1 };
  switch (options.sort) {
    case "rating":
      sort = { rating: -1, viewsCount: -1 };
      break;
    case "views":
      sort = { viewsCount: -1, createdAt: -1 };
      break;
    case "title":
      sort = { title: 1 };
      break;
    case "year":
      sort = { releaseYear: -1, rating: -1 };
      break;
    default:
      sort = { isFeatured: -1, createdAt: -1 };
      break;
  }

  const docs = await movieCol.find(filter).sort(sort).toArray();
  const mapped = docs.map(mapMovieDoc);

  if (!options.userId || mapped.length === 0) {
    return mapped;
  }

  const [watchlistDocs, progressDocs] = await Promise.all([
    watchlist.find({ userId: options.userId }).toArray(),
    watchProgress.find({ userId: options.userId }).toArray(),
  ]);

  const watchlistSet = new Set(watchlistDocs.map((w) => w.movieId));
  const progressMap = new Map<string, WatchProgressRecord>();
  for (const p of progressDocs) {
    progressMap.set(p.movieId, {
      movieId: p.movieId,
      positionSeconds: p.positionSeconds,
      durationSeconds: p.durationSeconds,
      updatedAt: p.updatedAt,
    });
  }

  return mapped.map((m) => ({
    ...m,
    inWatchlist: watchlistSet.has(m.id),
    progress: progressMap.get(m.id) ?? null,
  }));
}

export async function getMovieById(
  id: string,
  options: { includeDrafts?: boolean; userId?: string | null } = {}
): Promise<MovieWithUserState | null> {
  const { movies, watchlist, watchProgress } = await getCollections();
  const filter: Filter<MovieDoc> = {
    $or: [{ _id: id }, { slug: id }],
  };
  if (!options.includeDrafts) {
    filter.isPublished = true;
  }

  const doc = await movies.findOne(filter);
  if (!doc) return null;

  const movie = mapMovieDoc(doc);
  if (!options.userId) return movie;

  const [watchDoc, progDoc] = await Promise.all([
    watchlist.findOne({ userId: options.userId, movieId: movie.id }),
    watchProgress.findOne({ userId: options.userId, movieId: movie.id }),
  ]);

  return {
    ...movie,
    inWatchlist: Boolean(watchDoc),
    progress: progDoc
      ? {
          movieId: movie.id,
          positionSeconds: progDoc.positionSeconds,
          durationSeconds: progDoc.durationSeconds,
          updatedAt: progDoc.updatedAt,
        }
      : null,
  };
}

export async function incrementMovieViews(id: string): Promise<void> {
  const { movies } = await getCollections();
  await movies.updateOne({ _id: id }, { $inc: { viewsCount: 1 } });
}

export async function getUserWatchlist(
  userId: string
): Promise<MovieWithUserState[]> {
  const { movies, watchlist, watchProgress } = await getCollections();
  const entries = await watchlist
    .find({ userId })
    .sort({ createdAt: -1 })
    .toArray();
  if (entries.length === 0) return [];

  const movieIds = entries.map((e) => e.movieId);
  const [movieDocs, progDocs] = await Promise.all([
    movies.find({ _id: { $in: movieIds }, isPublished: true }).toArray(),
    watchProgress.find({ userId, movieId: { $in: movieIds } }).toArray(),
  ]);

  const movieMap = new Map(movieDocs.map((m) => [m._id, m]));
  const progMap = new Map(progDocs.map((p) => [p.movieId, p]));

  const results: MovieWithUserState[] = [];
  for (const entry of entries) {
    const doc = movieMap.get(entry.movieId);
    if (!doc) continue;
    const p = progMap.get(doc._id);
    results.push({
      ...mapMovieDoc(doc),
      inWatchlist: true,
      progress: p
        ? {
            movieId: doc._id,
            positionSeconds: p.positionSeconds,
            durationSeconds: p.durationSeconds,
            updatedAt: p.updatedAt,
          }
        : null,
    });
  }
  return results;
}

export async function getContinueWatching(
  userId: string,
  limit = 6
): Promise<MovieWithUserState[]> {
  const { movies, watchlist, watchProgress } = await getCollections();
  const entries = await watchProgress
    .find({ userId, positionSeconds: { $gt: 5 } })
    .sort({ updatedAt: -1 })
    .limit(limit)
    .toArray();

  if (entries.length === 0) return [];

  const movieIds = entries.map((e) => e.movieId);
  const [movieDocs, watchDocs] = await Promise.all([
    movies.find({ _id: { $in: movieIds }, isPublished: true }).toArray(),
    watchlist.find({ userId, movieId: { $in: movieIds } }).toArray(),
  ]);

  const movieMap = new Map(movieDocs.map((m) => [m._id, m]));
  const watchSet = new Set(watchDocs.map((w) => w.movieId));

  const results: MovieWithUserState[] = [];
  for (const entry of entries) {
    const doc = movieMap.get(entry.movieId);
    if (!doc) continue;
    results.push({
      ...mapMovieDoc(doc),
      inWatchlist: watchSet.has(doc._id),
      progress: {
        movieId: doc._id,
        positionSeconds: entry.positionSeconds,
        durationSeconds: entry.durationSeconds,
        updatedAt: entry.updatedAt,
      },
    });
  }
  return results;
}

export async function getAvailableGenres(): Promise<string[]> {
  const { movies } = await getCollections();
  const genres = await movies.distinct("genre", { isPublished: true });
  return genres.filter(Boolean).sort((a, b) => a.localeCompare(b));
}

export async function getAdminStats(): Promise<AdminStats> {
  const { movies, users, watchlist } = await getCollections();

  const [
    totalMovies,
    publishedMovies,
    draftMovies,
    featuredMovies,
    driveMovies,
    directMovies,
    viewsAgg,
    totalUsers,
    pendingUsers,
    approvedUsers,
    rejectedUsers,
    totalWatchlistEntries,
  ] = await Promise.all([
    movies.countDocuments(),
    movies.countDocuments({ isPublished: true }),
    movies.countDocuments({ isPublished: false }),
    movies.countDocuments({ isFeatured: true }),
    movies.countDocuments({ sourceType: "gdrive" }),
    movies.countDocuments({ sourceType: "direct" }),
    movies
      .aggregate<{ total: number }>([
        { $group: { _id: null, total: { $sum: "$viewsCount" } } },
      ])
      .toArray(),
    users.countDocuments(),
    users.countDocuments({ status: "pending" }),
    users.countDocuments({ status: "approved" }),
    users.countDocuments({ status: "rejected" }),
    watchlist.countDocuments(),
  ]);

  return {
    totalMovies,
    publishedMovies,
    draftMovies,
    featuredMovies,
    driveMovies,
    directMovies,
    totalViews: Number(viewsAgg[0]?.total ?? 0),
    totalUsers,
    pendingUsers,
    approvedUsers,
    rejectedUsers,
    totalWatchlistEntries,
  };
}

export async function getPendingUserCount(): Promise<number> {
  const { users } = await getCollections();
  return users.countDocuments({ status: "pending" });
}

export async function listAdminUsers(): Promise<AdminUserRow[]> {
  const { users, watchlist, watchProgress } = await getCollections();
  const [userDocs, watchAgg, progAgg] = await Promise.all([
    users.find().sort({ createdAt: -1 }).toArray(),
    watchlist
      .aggregate<{ _id: string; count: number }>([
        { $group: { _id: "$userId", count: { $sum: 1 } } },
      ])
      .toArray(),
    watchProgress
      .aggregate<{ _id: string; count: number }>([
        { $group: { _id: "$userId", count: { $sum: 1 } } },
      ])
      .toArray(),
  ]);

  const watchMap = new Map(watchAgg.map((r) => [r._id, r.count]));
  const progMap = new Map(progAgg.map((r) => [r._id, r.count]));

  const statusRank: Record<string, number> = {
    pending: 0,
    approved: 1,
    rejected: 2,
  };

  return userDocs
    .map((u): AdminUserRow => ({
      id: u._id,
      email: u.email,
      name: u.name,
      role: u.role === "admin" ? "admin" : "user",
      status:
        u.status === "pending" || u.status === "rejected"
          ? u.status
          : "approved",
      rejectionReason: u.rejectionReason || "",
      reviewedAt: u.reviewedAt ?? null,
      createdAt: u.createdAt,
      watchlistCount: watchMap.get(u._id) ?? 0,
      watchedCount: progMap.get(u._id) ?? 0,
    }))
    .sort((a, b) => {
      const rankDiff = (statusRank[a.status] ?? 1) - (statusRank[b.status] ?? 1);
      if (rankDiff !== 0) return rankDiff;
      return b.createdAt.localeCompare(a.createdAt);
    });
}
