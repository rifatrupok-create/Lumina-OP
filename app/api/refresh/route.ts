import { NextResponse } from "next/server";
import { generateAndStoreHomepageCache, getHomepageCache } from "@/lib/homepage-cache";
import { rateLimit, clientIp } from "@/lib/security";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // allow the full RSS sweep to finish

/**
 * Real server-side regeneration of the homepage cache.
 *
 * IMPORTANT: this AWAITS the work. On serverless runtimes a fire-and-forget
 * promise is killed the moment the response is returned, so the old "respond
 * immediately, regenerate in the background" approach never actually completed —
 * that was why refreshes appeared to hang forever. The cache fetch is deadline-
 * bounded (~200s) so it always returns within maxDuration.
 *
 * The client only hits this on a cold start (empty cache); normal "Refresh" just
 * re-reads + reshuffles the existing cache instantly.
 */
export async function POST(request: Request) {
  // This endpoint kicks off a full multi-minute RSS sweep, so it must not be a
  // free "burn server resources" button: throttle per client, and if the cache
  // is already fresh just return it instead of re-sweeping.
  if (!rateLimit(`refresh:${clientIp(request)}`, 3, 10 * 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  try {
    const existing = await getHomepageCache();
    if (existing?.generatedAt) {
      const ageMs = Date.now() - new Date(existing.generatedAt).getTime();
      if (ageMs >= 0 && ageMs < 5 * 60_000 && existing.articles.length > 0) {
        return NextResponse.json({
          success: true,
          articles: existing.articles,
          generatedAt: existing.generatedAt,
        });
      }
    }

    // Fuller budget than the cron — the client only hits this on a cold start
    // and is willing to wait for a well-populated first cache.
    const cache =
      (await generateAndStoreHomepageCache({ budgetMs: 120_000 })) ??
      (await getHomepageCache());

    return NextResponse.json({
      success: true,
      articles: cache?.articles ?? [],
      generatedAt: cache?.generatedAt ?? null,
    });
  } catch (error) {
    console.error("[Refresh] Error generating cache:", error);
    return NextResponse.json({ error: "Failed to refresh" }, { status: 500 });
  }
}
