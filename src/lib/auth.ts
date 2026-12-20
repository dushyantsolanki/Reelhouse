import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import type { SessionPayload, UserRole } from "./types";

export const SESSION_COOKIE_NAME = "reelhouse_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

let cachedSecret: Uint8Array | null = null;

function getAuthSecret(): Uint8Array {
  if (cachedSecret) return cachedSecret;

  const envSecret = process.env.AUTH_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    cachedSecret = new TextEncoder().encode(envSecret);
    return cachedSecret;
  }

  // Persist a strong generated secret under ./data/.auth-secret for local/single-node runs
  const dataDir = path.join(process.cwd(), "data");
  const secretPath = path.join(dataDir, ".auth-secret");
  try {
    fs.mkdirSync(dataDir, { recursive: true });
    if (fs.existsSync(secretPath)) {
      const existing = fs.readFileSync(secretPath, "utf8").trim();
      if (existing.length >= 32) {
        cachedSecret = new TextEncoder().encode(existing);
        return cachedSecret;
      }
    }
    const generated = crypto.randomBytes(48).toString("hex");
    fs.writeFileSync(secretPath, generated, { mode: 0o600 });
    cachedSecret = new TextEncoder().encode(generated);
    return cachedSecret;
  } catch {
    const ephemeral = crypto.randomBytes(48).toString("hex");
    cachedSecret = new TextEncoder().encode(ephemeral);
    return cachedSecret;
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(payload: {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}): Promise<string> {
  return new SignJWT({
    email: payload.email,
    name: payload.name,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getAuthSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getAuthSecret(), {
      algorithms: ["HS256"],
    });
    if (
      typeof payload.sub !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.name !== "string" ||
      (payload.role !== "admin" && payload.role !== "user")
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      name: payload.name,
      role: payload.role,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const verified = await verifySessionToken(token);
  if (!verified) return null;

  // Verify live approval status and role against MongoDB so rejected/revoked users
  // are immediately blocked from entering the portal or streaming movies.
  try {
    const { getCollections } = await import("./db");
    const { users } = await getCollections();
    const userDoc = await users.findOne({ _id: verified.sub });
    if (!userDoc) return null;
    if (userDoc.status !== "approved") return null;
    return {
      sub: userDoc._id,
      email: userDoc.email,
      name: userDoc.name,
      role: userDoc.role === "admin" ? "admin" : "user",
      exp: verified.exp,
    };
  } catch {
    return null;
  }
}

export function shouldUseSecureCookie(request?: Request): boolean {
  if (process.env.COOKIE_SECURE === "false") return false;
  if (process.env.COOKIE_SECURE === "true") return true;
  if (request) {
    const forwardedProto = request.headers.get("x-forwarded-proto");
    if (forwardedProto) {
      return forwardedProto.split(",")[0].trim() === "https";
    }
    try {
      return new URL(request.url).protocol === "https:";
    } catch {
      return false;
    }
  }
  return false;
}

export function buildSessionCookieOptions(request?: Request) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: shouldUseSecureCookie(request),
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}
