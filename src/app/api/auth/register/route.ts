import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCollections } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { registerSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const { users } = await getCollections();

    const existing = await users.findOne({ email });
    if (existing) {
      if (existing.status === "pending") {
        return NextResponse.json(
          {
            error:
              "An account with this email is already pending admin approval.",
          },
          { status: 409 }
        );
      }
      if (existing.status === "rejected") {
        return NextResponse.json(
          {
            error:
              "An access request for this email was previously rejected by an administrator.",
          },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const id = crypto.randomUUID();
    const passwordHash = await hashPassword(parsed.data.password);

    // All newly registered users start as 'pending' and cannot sign in
    // until an administrator approves their request.
    await users.insertOne({
      _id: id,
      email,
      name: parsed.data.name,
      passwordHash,
      role: "user",
      status: "pending",
      rejectionReason: "",
      reviewedAt: null,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json(
      {
        pending: true,
        user: {
          id,
          email,
          name: parsed.data.name,
          role: "user" as const,
          status: "pending" as const,
        },
        message:
          "Account request submitted! Please wait for an administrator to approve your account before signing in.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Unable to create account right now." },
      { status: 500 }
    );
  }
}
