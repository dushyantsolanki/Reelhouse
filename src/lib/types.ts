export type UserRole = "admin" | "user";

export type UserStatus = "pending" | "approved" | "rejected";

export type MovieSourceType = "gdrive" | "direct";

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  rejectionReason: string;
  reviewedAt: string | null;
  createdAt: string;
}

export interface MovieRecord {
  id: string;
  slug: string;
  title: string;
  synopsis: string;
  driveUrl: string;
  driveFileId: string | null;
  sourceType: MovieSourceType;
  posterUrl: string;
  backdropUrl: string;
  releaseYear: number;
  durationMinutes: number;
  genre: string;
  rating: number;
  quality: string;
  language: string;
  director: string;
  castList: string;
  isFeatured: boolean;
  isPublished: boolean;
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface WatchProgressRecord {
  movieId: string;
  positionSeconds: number;
  durationSeconds: number;
  updatedAt: string;
}

export interface MovieWithUserState extends MovieRecord {
  inWatchlist?: boolean;
  progress?: WatchProgressRecord | null;
}

export interface AdminStats {
  totalMovies: number;
  publishedMovies: number;
  draftMovies: number;
  featuredMovies: number;
  driveMovies: number;
  directMovies: number;
  totalViews: number;
  totalUsers: number;
  pendingUsers: number;
  approvedUsers: number;
  rejectedUsers: number;
  totalWatchlistEntries: number;
}

export interface AdminUserRow extends UserRecord {
  watchlistCount: number;
  watchedCount: number;
}

export interface SessionPayload {
  sub: string;
  email: string;
  name: string;
  role: UserRole;
  exp?: number;
}
