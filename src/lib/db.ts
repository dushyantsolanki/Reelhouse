import crypto from "node:crypto";
import { MongoClient, type Collection, type Db } from "mongodb";
import bcrypt from "bcryptjs";
import type { MovieSourceType, UserRole, UserStatus } from "./types";

export interface UserDoc {
  _id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: UserRole;
  status: UserStatus;
  rejectionReason: string;
  reviewedAt: string | null;
  createdAt: string;
}

export interface MovieDoc {
  _id: string;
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

export interface WatchlistDoc {
  userId: string;
  movieId: string;
  createdAt: string;
}

export interface WatchProgressDoc {
  userId: string;
  movieId: string;
  positionSeconds: number;
  durationSeconds: number;
  updatedAt: string;
}

export interface ReelhouseCollections {
  db: Db;
  users: Collection<UserDoc>;
  movies: Collection<MovieDoc>;
  watchlist: Collection<WatchlistDoc>;
  watchProgress: Collection<WatchProgressDoc>;
}

const globalForMongo = globalThis as unknown as {
  __reelhouseMongoClient?: Promise<MongoClient>;
  __reelhouseMongoInit?: Promise<ReelhouseCollections>;
};

const SEED_MOVIES: Omit<MovieDoc, "_id" | "createdAt" | "updatedAt">[] = [
  {
    slug: "sintel-the-dragon-rider",
    title: "Sintel",
    synopsis:
      "A lone wanderer crosses frozen ridges and sunlit ruins searching for the young dragon she rescued and lost. An intimate, sweeping fantasy short about devotion, memory, and the cost of looking back.",
    driveUrl:
      "https://download.blender.org/durian/trailer/sintel_trailer-720p.mp4",
    sourceType: "direct",
    driveFileId: null,
    posterUrl: "/posters/sintel.jpg",
    backdropUrl: "/posters/sintel-backdrop.jpg",
    releaseYear: 2010,
    durationMinutes: 15,
    genre: "Fantasy",
    rating: 8.6,
    quality: "1080p HD",
    language: "English",
    director: "Colin Levy",
    castList: "Halina Reijn, Thom Hoffman",
    isFeatured: true,
    isPublished: true,
    viewsCount: 1420,
  },
  {
    slug: "tears-of-steel",
    title: "Tears of Steel",
    synopsis:
      "In a rain-drenched future Amsterdam, a squad of scientists and fighters gathers at the old church to rewrite a heartbreak that unleashed an army of machines on the world.",
    driveUrl:
      "https://stream.mux.com/BV3YZtogl89mg9VcNBhhnHm02Y34zI1nlMuMQfAbl3dM/highest.mp4",
    sourceType: "direct",
    driveFileId: null,
    posterUrl: "/posters/tears-of-steel.jpg",
    backdropUrl: "/posters/tears-of-steel-backdrop.jpg",
    releaseYear: 2012,
    durationMinutes: 12,
    genre: "Sci-Fi",
    rating: 8.2,
    quality: "4K UHD",
    language: "English",
    director: "Ian Hubert",
    castList: "Derek de Lint, Sergio Hasselbaink, Vanja Rukavina",
    isFeatured: true,
    isPublished: true,
    viewsCount: 1185,
  },
  {
    slug: "big-buck-bunny",
    title: "Big Buck Bunny",
    synopsis:
      "A gentle giant of the forest wakes to a bright spring morning only to find three mischievous rodents disturbing the peace. Patience gives way to brilliantly staged woodland justice.",
    driveUrl: "https://media.w3.org/2010/05/bunny/trailer.mp4",
    sourceType: "direct",
    driveFileId: null,
    posterUrl: "/posters/big-buck-bunny.jpg",
    backdropUrl: "/posters/big-buck-bunny.jpg",
    releaseYear: 2008,
    durationMinutes: 10,
    genre: "Animation",
    rating: 7.9,
    quality: "1080p HD",
    language: "English",
    director: "Sacha Goedegebure",
    castList: "Jan Morgenstern (Score)",
    isFeatured: false,
    isPublished: true,
    viewsCount: 930,
  },
  {
    slug: "elephants-dream",
    title: "Elephants Dream",
    synopsis:
      "Two travelers—one idealistic, one deeply skeptical—navigate an endless surrealist machine whose shifting corridors reflect their clashing memories and fears.",
    driveUrl: "https://archive.org/download/ElephantsDream/ed_1024_512kb.mp4",
    sourceType: "direct",
    driveFileId: null,
    posterUrl: "/posters/elephants-dream.jpg",
    backdropUrl: "/posters/elephants-dream.jpg",
    releaseYear: 2006,
    durationMinutes: 11,
    genre: "Thriller",
    rating: 7.7,
    quality: "1080p HD",
    language: "English",
    director: "Bassam Kurdali",
    castList: "Tygo Gernandt, Cas Jansen",
    isFeatured: false,
    isPublished: true,
    viewsCount: 642,
  },
  {
    slug: "for-bigger-blazes",
    title: "Nightfall Run",
    synopsis:
      "High-altitude cinema showcasing stark horizons, desert speed, and nocturnal firelight captured on sweeping wide-format lenses.",
    driveUrl:
      "https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4",
    sourceType: "direct",
    driveFileId: null,
    posterUrl: "/posters/nightfall-run.jpg",
    backdropUrl: "/posters/nightfall-run.jpg",
    releaseYear: 2024,
    durationMinutes: 18,
    genre: "Action",
    rating: 7.8,
    quality: "4K UHD",
    language: "English",
    director: "Maya Lindholm",
    castList: "Arjun Rao, Claire Bellamy",
    isFeatured: false,
    isPublished: true,
    viewsCount: 518,
  },
  {
    slug: "for-bigger-escapes",
    title: "Coastline Drift",
    synopsis:
      "A meditative travel essay following Pacific fog banks, salt roads, and solitary towns along the edge of the continent at blue hour.",
    driveUrl:
      "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    sourceType: "direct",
    driveFileId: null,
    posterUrl: "/posters/coastline-drift.jpg",
    backdropUrl: "/posters/coastline-drift.jpg",
    releaseYear: 2025,
    durationMinutes: 22,
    genre: "Documentary",
    rating: 8.4,
    quality: "HDR10",
    language: "English",
    director: "Tomasz Nowak",
    castList: "Narrated by Elena Vance",
    isFeatured: false,
    isPublished: true,
    viewsCount: 407,
  },
];

function getMongoUri(): string {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not set. Add it to .env.local to connect to MongoDB Atlas."
    );
  }
  return uri;
}

function getMongoDbName(): string {
  const explicit = process.env.MONGODB_DB?.trim();
  if (explicit) return explicit;
  try {
    const parsed = new URL(getMongoUri().replace("mongodb+srv://", "https://"));
    const fromPath = parsed.pathname.replace(/^\//, "").trim();
    if (fromPath) return fromPath;
  } catch {
    // fallback below
  }
  return "reelhouse";
}

async function getMongoClient(): Promise<MongoClient> {
  if (!globalForMongo.__reelhouseMongoClient) {
    const client = new MongoClient(getMongoUri(), {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000,
    });
    globalForMongo.__reelhouseMongoClient = client.connect().catch((err) => {
      globalForMongo.__reelhouseMongoClient = undefined;
      throw err;
    });
  }
  return globalForMongo.__reelhouseMongoClient;
}

async function initializeMongo(): Promise<ReelhouseCollections> {
  const client = await getMongoClient();
  const db = client.db(getMongoDbName());

  const users = db.collection<UserDoc>("users");
  const movies = db.collection<MovieDoc>("movies");
  const watchlist = db.collection<WatchlistDoc>("watchlist");
  const watchProgress = db.collection<WatchProgressDoc>("watch_progress");

  // Ensure indexes idempotently
  await Promise.all([
    users.createIndex({ email: 1 }, { unique: true }),
    users.createIndex({ status: 1, createdAt: -1 }),
    movies.createIndex({ slug: 1 }, { unique: true }),
    movies.createIndex({ isPublished: 1, isFeatured: -1, createdAt: -1 }),
    movies.createIndex({ genre: 1 }),
    watchlist.createIndex({ userId: 1, movieId: 1 }, { unique: true }),
    watchProgress.createIndex({ userId: 1, movieId: 1 }, { unique: true }),
    watchProgress.createIndex({ userId: 1, updatedAt: -1 }),
  ]);

  const now = new Date().toISOString();

  // Seed default admin account
  const adminEmail = (
    process.env.ADMIN_EMAIL || "admin@reelhouse.local"
  ).toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin@1234";

  const existingAdmin = await users.findOne({ email: adminEmail });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await users.insertOne({
      _id: crypto.randomUUID(),
      email: adminEmail,
      name: "Studio Admin",
      passwordHash,
      role: "admin",
      status: "approved",
      rejectionReason: "",
      reviewedAt: now,
      createdAt: now,
    });
  } else if (existingAdmin.status !== "approved") {
    await users.updateOne(
      { _id: existingAdmin._id },
      { $set: { status: "approved" } }
    );
  }

  // Seed default viewer demo account
  const viewerEmail = "viewer@reelhouse.local";
  const existingViewer = await users.findOne({ email: viewerEmail });
  if (!existingViewer) {
    const viewerHash = await bcrypt.hash("Viewer@1234", 10);
    await users.insertOne({
      _id: crypto.randomUUID(),
      email: viewerEmail,
      name: "Alex Mercer",
      passwordHash: viewerHash,
      role: "user",
      status: "approved",
      rejectionReason: "",
      reviewedAt: now,
      createdAt: now,
    });
  }

  // Seed sample catalog once when empty
  const movieCount = await movies.countDocuments();
  if (movieCount === 0) {
    const docs: MovieDoc[] = SEED_MOVIES.map((movie, idx) => {
      const ts = new Date(Date.now() - idx * 60_000).toISOString();
      return {
        _id: crypto.randomUUID(),
        ...movie,
        createdAt: ts,
        updatedAt: ts,
      };
    });
    await movies.insertMany(docs, { ordered: false });
  }

  return { db, users, movies, watchlist, watchProgress };
}

export async function getCollections(): Promise<ReelhouseCollections> {
  if (!globalForMongo.__reelhouseMongoInit) {
    globalForMongo.__reelhouseMongoInit = initializeMongo().catch((err) => {
      globalForMongo.__reelhouseMongoInit = undefined;
      throw err;
    });
  }
  return globalForMongo.__reelhouseMongoInit;
}
