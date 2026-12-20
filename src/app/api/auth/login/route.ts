import { NextResponse } from "next/server";
import { getCollections } from "@/lib/db";
import {
  buildSessionCookieOptions,
  createSessionToken,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from "@/lib/auth";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const { users } = await getCollections();
    const userDoc = await users.findOne({ email });

    if (!userDoc) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(
      parsed.data.password,
      userDoc.passwordHash
    );
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (userDoc.status === "pending") {
      const response = NextResponse.json(
        {
          code: "ACCOUNT_PENDING",
          error:
            "Your account is waiting for admin approval. You can sign in and watch movies once approved.",
        },
        { status: 403 }
      );
      response.cookies.set({
        name: SESSION_COOKIE_NAME,
        value: "",
        httpOnly: true,
        path: "/",
        maxAge: 0,
      });
      return response;
    }

    if (userDoc.status === "rejected") {
      const reason = (userDoc.rejectionReason || "").trim();
      const response = NextResponse.json(
        {
          code: "ACCOUNT_REJECTED",
          error: reason
            ? `Your login request was rejected by an administrator: ${reason}`
            : "Your login request was rejected by an administrator. You cannot enter the user portal.",
        },
        { status: 403 }
      );
      response.cookies.set({
        name: SESSION_COOKIE_NAME,
        value: "",
        httpOnly: true,
        path: "/",
        maxAge: 0,
      });
      return response;
    }

    const user = {
      id: userDoc._id,
      email: userDoc.email,
      name: userDoc.name,
      role: userDoc.role === "admin" ? ("admin" as const) : ("user" as const),
    };

    const token = await createSessionToken(user);
    const response = NextResponse.json({ user });
    response.cookies.set({
      ...buildSessionCookieOptions(request),
      value: token,
    });
    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
