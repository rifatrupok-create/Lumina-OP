/**
 * Paywall detection — heuristics only, no blocking.
 *
 * Two signals are combined:
 *   1. Known-paywalled domains (hostname match, www. stripped)
 *   2. Keyword patterns in the article excerpt / content snippet
 *
 * Detection is intentionally conservative: a false-positive (free article
 * shown with a lock) is worse UX than a false-negative (paywalled article
 * shown without one). When in doubt we default to false.
 */

/** Domains that are fully or mostly paywalled (at least for general news content). */
const PAYWALL_DOMAINS = new Set([
  // Global broadsheets
  "nytimes.com",
  "wsj.com",
  "ft.com",
  "economist.com",
  "washingtonpost.com",
  "theatlantic.com",
  "newyorker.com",
  "wired.com",
  // UK press
  "thetimes.co.uk",
  "telegraph.co.uk",
  "thetelegraph.co.uk",
  "spectator.co.uk",
  "thespectator.co.uk",
  // Business / finance
  "bloomberg.com",
  "businessinsider.com",
  // Long-form / specialist
  "foreignpolicy.com",
  "foreignaffairs.com",
  "hbr.org",
  "technologyreview.com",
  "scientificamerican.com",
  "nautil.us",
]);

/** Phrases that appear in truncated excerpt text when a paywall is present. */
const PAYWALL_SNIPPETS = [
  "subscribe to read",
  "subscribers only",
  "exclusive to subscribers",
  "sign in to read",
  "sign up to read",
  "members only",
  "premium content",
  "this article is for subscribers",
  "continue reading with a subscription",
  "read the full article",
  "to continue reading",
  "unlock this article",
  "for subscribers",
  "digital subscription",
];

/**
 * Returns true if the article is (likely) behind a paywall.
 *
 * @param url        - Original article URL.
 * @param snippet    - Optional excerpt / contentSnippet from the RSS feed.
 */
export function isPaywalled(url: string, snippet?: string | null): boolean {
  try {
    const hostname = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    if (PAYWALL_DOMAINS.has(hostname)) return true;
  } catch {
    // Malformed URL — fail open (assume not paywalled)
    return false;
  }

  if (snippet) {
    const lower = snippet.toLowerCase();
    if (PAYWALL_SNIPPETS.some((kw) => lower.includes(kw))) return true;
  }

  return false;
}
