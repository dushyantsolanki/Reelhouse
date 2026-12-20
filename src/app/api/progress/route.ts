import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getCollections } from "@/lib/db";
import { progressSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ ok: false, skipped: true });
  }

  try {
    const body = await request.json();
    const parsed = progressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid progress data." }, { status: 400 });
    }

    const { movieId, positionSeconds, durationSeconds } = parsed.data;
    const { watchProgress } = await getCollections();

    // Clear progress if finished (>= 96%)
    if (durationSeconds > 0 && positionSeconds / durationSeconds >= 0.96) {
      await watchProgress.deleteOne({ userId: session.sub, movieId });
      return NextResponse.json({ ok: true, completed: true });
    }

    await watchProgress.updateOne(
      { userId: session.sub, movieId },
      {
        $set: {
          userId: session.sub,
          movieId,
          positionSeconds,
          durationSeconds,
          updatedAt: new Date().toISOString(),
        },
      },
      { upsert: true }
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/progress error:", error);
    return NextResponse.json(
      { error: "Unable to save progress." },
      { status: 500 }
    );
  }
}
