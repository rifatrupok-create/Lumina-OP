/**
 * GET /api/trending?limit=30&days=7
 *
 * Returns the top liked story snapshots from the past N days,
 * ordered by likeCount descending.
 *
 * Query params:
 *   limit  — number of results (default 30, max 100)
 *   days   — how many days back to look (default 7, max 30)
 *
 * Cached for 60 seconds (revalidates quickly but avoids hammering the DB
 * if many users hit the Trending tab simultaneously).
 */

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rateLimit, clientIp } from "@/lib/security";

export async function GET(req: NextRequest) {
  const ip = clientIp(req);
  if (!rateLimit(`trending:${ip}`, 60, 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const params = req.nextUrl.searchParams;
  const limit  = Math.min(100, Math.max(1, Number(params.get("limit"))  || 30));
  const days   = Math.min(30,  Math.max(1, Number(params.get("days"))   || 7));

  const since = new Date(Date.now() - days * 86_400_000);

  try {
    const stories = await prisma.storySnapshot.findMany({
      where: {
        snapAt:    { gte: since },
        likeCount: { gt: 0 },
      },
      orderBy: { likeCount: "desc" },
      take: limit,
      select: {
        slug:      true,
        url:       true,
        title:     true,
        excerpt:   true,
        imageUrl:  true,
        source:    true,
        pubDate:   true,
        category:  true,
        isPaywall: true,
        likeCount: true,
        snapAt:    true,
      },
    });

    return NextResponse.json(
      { stories, generatedAt: new Date().toISOString() },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30",
        },
      }
    );
  } catch (err) {
    console.error("[Trending API]", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
