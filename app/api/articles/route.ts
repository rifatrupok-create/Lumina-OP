import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { safeParseInt, rateLimit, clientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!rateLimit(`articles:${clientIp(request)}`, 60, 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const { searchParams } = new URL(request.url);
  const limit = safeParseInt(searchParams.get("limit"), 50, 1, 100);
  const offset = safeParseInt(searchParams.get("offset"), 0, 0, 100_000);

  const [articles, lastRefreshedSetting] = await Promise.all([
    prisma.article.findMany({
      orderBy: { pubDate: "desc" },
      take: limit,
      skip: offset,
      include: {
        source: {
          select: { name: true }
        }
      }
    }),
    prisma.systemSetting.findUnique({ where: { key: "lastRefreshedAt" } }),
  ]);

  const formatted = articles.map(a => ({
    id: a.id,
    title: a.title,
    link: a.link,
    pubDate: a.pubDate,
    contentSnippet: a.contentSnippet,
    image: a.image,
    sourceName: a.source?.name || "Unknown Source"
  }));

  return NextResponse.json({
    articles: formatted,
    lastUpdated: lastRefreshedSetting?.value || new Date().toISOString(),
    lastRefreshedFromSources: lastRefreshedSetting?.value || null
  });
}
