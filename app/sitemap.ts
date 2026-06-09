import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { APP_URL } from "@/lib/brand";

/**
 * Dynamic sitemap served at /sitemap.xml by Next.js.
 *
 * Covers:
 *  1. All static pages (home, about, legal…)
 *  2. Every /story/[slug] page persisted by the homepage-cache refresh.
 *     New stories appear here within the next cache cycle (~15 min by default).
 *
 * Capped at 5 000 story URLs per RFC-recommended sitemap size.
 * For larger archives split into a sitemap index (future work).
 */
export const revalidate = 3600; // revalidate once per hour

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = APP_URL.replace(/\/$/, "");

  // ── Static pages ────────────────────────────────────────────────────────────
  const statics: MetadataRoute.Sitemap = [
    { url: base,                        lastModified: new Date(), changeFrequency: "hourly",  priority: 1.0 },
    { url: `${base}/about`,             lastModified: new Date(), changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/contact`,           lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/privacy`,           lastModified: new Date(), changeFrequency: "yearly",  priority: 0.5 },
    { url: `${base}/terms`,             lastModified: new Date(), changeFrequency: "yearly",  priority: 0.5 },
    { url: `${base}/beta-disclaimer`,   lastModified: new Date(), changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/copyright`,         lastModified: new Date(), changeFrequency: "yearly",  priority: 0.4 },
  ];

  // ── Story snapshot pages ─────────────────────────────────────────────────────
  let storyEntries: MetadataRoute.Sitemap = [];
  try {
    const stories = await prisma.storySnapshot.findMany({
      select: { slug: true, snapAt: true, pubDate: true },
      orderBy: { snapAt: "desc" },
      take: 5000,
    });

    storyEntries = stories.map((s: { slug: string; snapAt: Date; pubDate: Date | null }) => ({
      url:             `${base}/story/${s.slug}`,
      lastModified:    s.pubDate ?? s.snapAt,
      changeFrequency: "weekly" as const,
      priority:        0.65,
    }));
  } catch (err) {
    // DB unavailable at build time — silently return static-only sitemap
    console.warn("[Sitemap] Could not fetch story snapshots:", err);
  }

  return [...statics, ...storyEntries];
}
