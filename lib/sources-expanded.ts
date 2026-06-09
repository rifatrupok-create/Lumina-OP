// Lumina — Your RSS source catalog.
//
// This file ships EMPTY on purpose: Lumina is a framework, not a publication.
// You decide what your aggregator reads. Add any RSS/Atom feeds you have the
// right to consume, one entry per feed, following the example below.
//
// Field guide:
//   id         — unique kebab-case identifier (e.g. "example-world")
//   name       — publisher display name shown on cards (e.g. "Example News")
//   feedName   — which of the publisher's feeds this is (e.g. "World", "Tech")
//   url        — the RSS/Atom feed URL
//   category   — display chip shown in the UI filter (free-form, e.g. "World News")
//   group      — ordering bucket; drives the homepage blend (see GROUP_ORDER)
//   lang       — "en" (the freshness pipeline currently filters to English feeds)
//   reputable  — optional; marks feeds eligible for the Breaking tab/ticker
//   enabled    — set false to keep an entry but skip fetching it
//
// After editing this list, run `npx prisma db seed` to sync sources to the DB.

export type SourceGroup =
  | "general"
  | "technology"
  | "sports"
  | "politics"
  | "business"
  | "science"
  | "regional";

/** Feed ordering priority (lower index = surfaced earlier). */
export const GROUP_ORDER: SourceGroup[] = [
  "general",
  "technology",
  "sports",
  "politics",
  "business",
  "science",
  "regional",
];

export type NewsSource = {
  id: string;
  name: string;
  feedName: string;
  url: string;
  category: string;       // display chip
  group: SourceGroup;     // ordering bucket
  lang: "en";             // English-only pipeline (for now)
  reputable?: boolean;    // eligible for the Breaking tab
  enabled: boolean;
};

export const ALL_SOURCES: NewsSource[] = [
  // Add your feeds here. Example (replace with a real feed you want to follow):
  //
  // {
  //   id: "example-world",
  //   name: "Example News",
  //   feedName: "World",
  //   url: "https://example.com/rss/world.xml",
  //   category: "World News",
  //   group: "general",
  //   lang: "en",
  //   reputable: true,
  //   enabled: true,
  // },
];
