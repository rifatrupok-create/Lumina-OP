import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { generateAndStoreHomepageCache } from "@/lib/homepage-cache";

/** Constant-time string comparison — prevents timing attacks on the secret. */
function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

/**
 * External-scheduler endpoint for periodic feed refresh.
 *
 * This is configured to run once per day so it works on free Hobby accounts.
 * See README.md for scheduling recommendations.
 *
 * Security: Protected by the CRON_SECRET environment variable.
 */
export const maxDuration = 300; // 5 minutes

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");

  if (process.env.CRON_SECRET) {
    const expected = `Bearer ${process.env.CRON_SECRET}`;
    if (!authHeader || !safeEqual(authHeader, expected)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  } else if (process.env.NODE_ENV === "production") {
    // In production this endpoint MUST be protected. Without a secret it's an open
    // "trigger heavy work" button, so refuse rather than run the sweep unauthenticated.
    // (On persistent hosts the native in-process timer keeps the cache fresh — this route is
    // only needed for external schedulers, which should send the Bearer secret.)
    console.error("[Cron] CRON_SECRET not set in production — refusing unauthenticated call.");
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  } else {
    // Local/dev only: allow the call without a secret for testing.
    console.warn("[Cron] CRON_SECRET not set — allowing unauthenticated call (dev only)");
  }

  try {
    // AWAIT the work — on serverless a fire-and-forget promise is killed as soon
    // as the response returns, so the cron must block until the cache is built.
    //
    // Short fetch budget (~22s) so this fits inside external schedulers' request
    // windows (e.g. cron-job.org times out around 30s) and never overlaps with
    // the next run. Source order is shuffled each run, so calling this every few
    // minutes rotates coverage across the whole feed list over time.
    const cache = await generateAndStoreHomepageCache({
      budgetMs: 22_000,
      perFeedTimeoutMs: 6_000,
    });

    return NextResponse.json({
      success: true,
      message: "Homepage cache regenerated",
      articleCount: cache?.articles.length ?? 0,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[Cron Refresh] Error:", error);
    return NextResponse.json({ error: "Failed to trigger refresh" }, { status: 500 });
  }
}
