import { NextResponse } from "next/server";
import { getHomepageCache, startBackgroundTasks } from "@/lib/homepage-cache";

export const dynamic = "force-dynamic";

// In local/dev this starts the periodic content updater; on serverless hosts it's a no-op
// (the cron job at /api/cron/refresh keeps the cache fresh in production).
startBackgroundTasks();

export async function GET() {
  try {
    const cached = await getHomepageCache();
    // No cache yet (fresh deploy) → return empty so the page renders immediately;
    // the client then triggers a one-time server regeneration via /api/refresh.
    return NextResponse.json(cached ?? { articles: [], breaking: [], generatedAt: null });
  } catch (error) {
    console.error("Homepage GET error:", error);
    return NextResponse.json({ error: "Failed to load homepage" }, { status: 500 });
  }
}
