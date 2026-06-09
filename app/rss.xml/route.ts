import { NextResponse } from "next/server";
import { getHomepageCache } from "@/lib/homepage-cache";
import { APP_NAME, APP_URL } from "@/lib/brand";

export const dynamic = "force-dynamic";

// Re-validated server-side every hour (matches the cache refresh cycle)
export const revalidate = 3600;

function escapeXml(str: string): string {
  return str
    .replace(/&/g,  "&amp;")
    .replace(/</g,  "&lt;")
    .replace(/>/g,  "&gt;")
    .replace(/"/g,  "&quot;")
    .replace(/'/g,  "&#39;");  // numeric ref — valid in both XML and HTML parsers
}

export async function GET() {
  const cached = await getHomepageCache().catch(() => null);

  // Only include articles that have an image (as requested)
  const articles: {
    title: string;
    link: string;
    contentSnippet?: string;
    pubDate: string;
    sourceName: string;
    image?: string | null;
    category?: string;
  }[] = (cached?.articles ?? []).filter((a: { image?: string | null }) => !!a.image);

  const base = APP_URL.replace(/\/$/, "");
  const buildDate = new Date().toUTCString();

  const items = articles
    .slice(0, 200) // cap at 200 items for feed size
    .map(a => `
    <item>
      <title>${escapeXml(a.title)}</title>
      <link>${escapeXml(a.link)}</link>
      <description>${escapeXml(a.contentSnippet ?? "")}</description>
      <pubDate>${new Date(a.pubDate).toUTCString()}</pubDate>
      <source url="${escapeXml(a.link)}">${escapeXml(a.sourceName)}</source>
      ${a.category ? `<category>${escapeXml(a.category)}</category>` : ""}
      <media:content url="${escapeXml(a.image ?? "")}" medium="image"/>
    </item>`)
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:atom="http://www.w3.org/2005/Atom"
  xmlns:media="http://search.yahoo.com/mrss/"
  xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escapeXml(APP_NAME)} — World News Feed</title>
    <link>${base}</link>
    <description>Curated news from reputable sources worldwide. Image articles only. Updated hourly.</description>
    <language>en</language>
    <lastBuildDate>${buildDate}</lastBuildDate>
    <ttl>60</ttl>
    <atom:link href="${base}/rss.xml" rel="self" type="application/rss+xml"/>
    ${items}
  </channel>
</rss>`.trim();

  return new NextResponse(xml, {
    headers: {
      "Content-Type":  "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=600",
    },
  });
}
