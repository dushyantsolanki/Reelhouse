import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getAdminStats, listAdminUsers } from "@/lib/movies";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const [stats, users] = await Promise.all([getAdminStats(), listAdminUsers()]);
  return NextResponse.json({ stats, users });
}
