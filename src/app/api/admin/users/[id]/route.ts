import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getCollections } from "@/lib/db";
import { listAdminUsers } from "@/lib/movies";
import { userStatusUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    if (id === session.sub) {
      return NextResponse.json(
        { error: "You cannot change the approval status of your own admin account." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = userStatusUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid status update." },
        { status: 400 }
      );
    }

    const { users } = await getCollections();
    const existing = await users.findOne({ _id: id });
    if (!existing) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const reason =
      parsed.data.status === "rejected"
        ? parsed.data.rejectionReason.trim()
        : "";

    await users.updateOne(
      { _id: id },
      {
        $set: {
          status: parsed.data.status,
          rejectionReason: reason,
          reviewedAt: new Date().toISOString(),
        },
      }
    );

    const allUsers = await listAdminUsers();
    const updatedUser = allUsers.find((u) => u.id === id) ?? null;

    return NextResponse.json({ user: updatedUser });
  } catch (error) {
    console.error("PATCH /api/admin/users/[id] error:", error);
    return NextResponse.json(
      { error: "Unable to update user approval status." },
      { status: 500 }
    );
  }
}
