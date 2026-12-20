import { z } from "zod";
import { parseMovieSource } from "./drive";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(60),
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128),
});

export const movieInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(120),
  synopsis: z
    .string()
    .trim()
    .min(10, "Synopsis must be at least 10 characters.")
    .max(2000),
  driveUrl: z
    .string()
    .trim()
    .min(1, "Google Drive link or video URL is required.")
    .refine((value) => parseMovieSource(value) !== null, {
      message:
        "Enter a valid Google Drive share link, file ID, or direct HTTPS video URL.",
    }),
  posterUrl: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .default(""),
  backdropUrl: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .default(""),
  releaseYear: z.coerce
    .number()
    .int()
    .min(1900, "Enter a valid release year.")
    .max(2035, "Enter a valid release year."),
  durationMinutes: z.coerce
    .number()
    .int()
    .min(1, "Duration must be at least 1 minute.")
    .max(999, "Duration seems too long."),
  genre: z.string().trim().min(1, "Select a genre.").max(40),
  rating: z.coerce
    .number()
    .min(0, "Rating must be between 0 and 10.")
    .max(10, "Rating must be between 0 and 10."),
  quality: z.string().trim().min(1).max(20).default("1080p HD"),
  language: z.string().trim().min(1).max(40).default("English"),
  director: z.string().trim().max(120).optional().default(""),
  castList: z.string().trim().max(500).optional().default(""),
  isFeatured: z.boolean().optional().default(false),
  isPublished: z.boolean().optional().default(true),
});

export const moviePatchSchema = movieInputSchema.partial();

export const progressSchema = z.object({
  movieId: z.string().trim().min(1),
  positionSeconds: z.coerce.number().min(0).max(86400),
  durationSeconds: z.coerce.number().min(0).max(86400),
});

export const watchlistToggleSchema = z.object({
  movieId: z.string().trim().min(1),
});

export const driveInspectSchema = z.object({
  url: z.string().trim().min(1, "Paste a Google Drive link or file ID."),
});

export const userStatusUpdateSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  rejectionReason: z.string().trim().max(300).optional().default(""),
});
