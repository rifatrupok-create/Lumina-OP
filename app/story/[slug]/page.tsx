/**
 * /story/[slug] — SEO-optimised story snapshot page
 *
 * Each article saved by the homepage-cache refresh gets its own crawlable page.
 * The page shows the headline, source, excerpt, and a prominent CTA to read
 * the full article at the original publisher's site.
 *
 * Included in /sitemap.xml automatically via the dynamic sitemap.
 * JSON-LD (NewsArticle) is injected for Google News / structured-data crawlers.
 */

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { APP_NAME, APP_URL } from "@/lib/brand";

interface Props {
  params: { slug: string };
}

async function getStory(slug: string) {
  return prisma.storySnapshot.findUnique({ where: { slug } });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const story = await getStory(params.slug);
  if (!story) return { title: "Story not found" };

  const description = story.excerpt
    ? story.excerpt.slice(0, 160)
    : `Read the full story from ${story.source ?? "a trusted publisher"} on ${APP_NAME}.`;

  // Per-story generated OG image (always available — shows title + source on branded bg,
  // with article image as a right-panel if it has one).
  const storyOgUrl  = `${APP_URL}/story/${story.slug}/opengraph-image`;

  // Use article image as primary if available (larger, more visual); fall back to generated.
  const ogImages = story.imageUrl
    ? [
        { url: story.imageUrl, width: 1200, height: 630, alt: story.title },
        { url: storyOgUrl,     width: 1200, height: 630, alt: story.title, type: "image/png" as const },
      ]
    : [
        { url: storyOgUrl, width: 1200, height: 630, alt: story.title, type: "image/png" as const },
      ];

  return {
    title: story.title,
    description,
    openGraph: {
      title:         story.title,
      description,
      url:           `${APP_URL}/story/${story.slug}`,
      type:          "article",
      publishedTime: story.pubDate?.toISOString(),
      siteName:      APP_NAME,
      locale:        "en_US",
      images:        ogImages,
    },
    twitter: {
      card:        "summary_large_image",   // always large — we have a generated fallback
      title:       story.title,
      description,
      images:      [ogImages[0].url],
    },
    alternates: {
      canonical: `${APP_URL}/story/${story.slug}`,
    },
  };
}

export default async function StoryPage({ params }: Props) {
  const story = await getStory(params.slug);
  if (!story) notFound();

  const formattedDate = story.pubDate
    ? new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZoneName: "short",
      }).format(story.pubDate)
    : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: story.title,
    description: story.excerpt ?? undefined,
    url: story.url,
    datePublished: story.pubDate?.toISOString(),
    image: story.imageUrl ?? undefined,
    publisher: {
      "@type": "NewsMediaOrganization",
      name: story.source ?? APP_NAME,
    },
    isAccessibleForFree: !story.isPaywall,
    ...(story.isPaywall ? { hasPart: { "@type": "WebPageElement", isAccessibleForFree: false } } : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)]">
        <div className="max-w-2xl mx-auto px-6 py-12">

          {/* Back */}
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)] transition-colors mb-8"
          >
            ← Back to {APP_NAME}
          </Link>

          {/* Hero image */}
          {story.imageUrl && (
            <div className="rounded-2xl overflow-hidden mb-8 border border-[var(--color-border)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={story.imageUrl}
                alt=""
                className="w-full h-64 object-cover"
              />
            </div>
          )}

          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            {story.source && (
              <span className="text-sm font-semibold text-[var(--color-text)]">
                {story.source}
              </span>
            )}
            {story.category && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--color-border)] text-[var(--color-muted)]">
                {story.category}
              </span>
            )}
            {story.isPaywall && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400 flex items-center gap-1">
                🔒 Subscriber content
              </span>
            )}
            {formattedDate && (
              <span className="text-xs text-[var(--color-muted)] ml-auto tabular-nums">
                {formattedDate}
              </span>
            )}
          </div>

          {/* Headline */}
          <h1 className="text-3xl font-semibold tracking-tight leading-snug mb-5">
            {story.title}
          </h1>

          {/* Excerpt */}
          {story.excerpt && (
            <p className="text-lg leading-relaxed text-[var(--color-muted)] mb-8">
              {story.excerpt}
            </p>
          )}

          {/* Paywall warning */}
          {story.isPaywall && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 px-4 py-3 mb-6 text-sm text-amber-700 dark:text-amber-400">
              🔒 This article may require a subscription to read in full at the publisher&apos;s site.
            </div>
          )}

          {/* Primary CTA */}
          <a
            href={story.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[var(--color-text)] text-[var(--color-card)] font-medium text-sm hover:opacity-90 transition mb-8"
          >
            Read full article →
          </a>

          {/* Attribution note */}
          <p className="text-xs text-[var(--color-muted)] border-t border-[var(--color-border)] pt-6 mt-6 leading-relaxed">
            This page is an archive snapshot from {APP_NAME} — a news aggregator.
            The original article was published by{" "}
            <strong className="text-[var(--color-text)]">{story.source ?? "the publisher"}</strong> and is
            hosted exclusively on their website. {APP_NAME} does not reproduce article content.
          </p>

          {/* Likes */}
          {story.likeCount > 0 && (
            <p className="text-xs text-[var(--color-muted)] mt-2">
              👍 {story.likeCount} reader{story.likeCount !== 1 ? "s" : ""} liked this story
            </p>
          )}
        </div>
      </div>
    </>
  );
}

// Revalidate every 10 minutes so like counts and edits refresh without a deploy
export const revalidate = 600;
