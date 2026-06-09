import Parser from "rss-parser";
import * as cheerio from "cheerio";
import { isFetchableUrl, isFetchableUrlStrict } from "./security";

// Parser is used only for parseString() — the HTTP fetch is done by fetchFeedText()
// so the parser never makes its own requests and its headers/timeout are irrelevant.
const parser = new Parser({ timeout: 10000 });

// Realistic Chrome browser headers — indistinguishable from an end-user visiting the feed URL
const BROWSER_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "Accept":
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
  "Accept-Encoding": "gzip, deflate, br",
  "Cache-Control": "no-cache",
  "Pragma": "no-cache",
};

async function fetchFeedText(url: string, timeoutMs = 10_000): Promise<string> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: BROWSER_HEADERS,
      redirect: "follow",
    });
    // Re-validate the FINAL url after redirects — a public URL can 302 to an
    // internal target that the pre-fetch guard wouldn't catch (SSRF defense).
    if (res.url && res.url !== url && !isFetchableUrl(res.url)) {
      throw new Error("Redirected to a non-public URL");
    }
    if (!res.ok) {
      const err: any = new Error(`Status code ${res.status}`);
      err.statusCode = res.status;
      throw err;
    }
    const text = await res.text();
    // Guard against pathologically large feeds eating the heap (memory safety on
    // small containers). Normal RSS is well under this; skip anything huge.
    if (text.length > 5_000_000) {
      throw new Error("Feed too large");
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export type ParsedArticle = {
  id: string;
  sourceId: string;
  sourceName: string;
  title: string;
  link: string;
  pubDate: string;
  content: string;
  contentSnippet: string;
  image: string | null;
  region: string;
  country: string;
  category: string;
};

function extractImage(item: any, content: string): string | null {
  if (item.enclosure?.url && /\.(jpg|jpeg|png|webp|gif)/i.test(item.enclosure.url)) {
    return item.enclosure.url;
  }

  const mediaContent = item["media:content"];
  if (mediaContent) {
    if (Array.isArray(mediaContent)) {
      for (const mc of mediaContent) {
        const url = mc?.url || mc?.$?.url;
        if (url) return url;
      }
    } else {
      const url = mediaContent.url || mediaContent?.$?.url;
      if (url) return url;
    }
  }

  const mediaThumbnail = item["media:thumbnail"];
  if (mediaThumbnail) {
    const url =
      typeof mediaThumbnail === "string"
        ? mediaThumbnail
        : mediaThumbnail.url || mediaThumbnail?.$?.url;
    if (url) return url;
  }

  if (item["itunes:image"]?.href) return item["itunes:image"].href;

  const imgMatch = content.match(/<img[^>]+src=["']([^"']+\.(?:jpg|jpeg|png|webp|gif)[^"']*)["']/i);
  if (imgMatch) return imgMatch[1];

  return null;
}

function extractSnippet(item: any): string {
  const raw =
    item["content:encoded"] ||
    item.content ||
    item.contentSnippet ||
    item.summary ||
    item.description ||
    "";
  return raw.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim().substring(0, 320);
}

function normalizeDate(item: any): string {
  const raw = item.pubDate || item.isoDate;
  if (!raw) return new Date().toISOString();
  const d = new Date(raw);
  if (isNaN(d.getTime())) return new Date().toISOString();
  if (d.getTime() > Date.now() + 60_000) return new Date().toISOString();
  return d.toISOString();
}

async function fetchWithRetry(url: string, retries = 1, timeoutMs = 10_000): Promise<any> {
  try {
    const text = await fetchFeedText(url, timeoutMs);
    return await parser.parseString(text);
  } catch (err: any) {
    const isRetryable =
      err?.name === "AbortError" ||
      err?.message?.includes("timeout") ||
      err?.code === "ETIMEDOUT" ||
      err?.code === "ECONNRESET";
    if (retries > 0 && isRetryable) {
      await new Promise(r => setTimeout(r, 1000));
      return fetchWithRetry(url, retries - 1, timeoutMs);
    }
    throw err;
  }
}

export type FetchFeedOptions = { timeoutMs?: number; retries?: number };

/** Outcome of a feed fetch — `ok` lets callers distinguish a real error from an empty feed. */
export type FetchFeedResult = {
  ok: boolean;
  articles: ParsedArticle[];
  errorKind?: string; // "TIMEOUT" | "DNS" | "HTTP <code>" | "PARSE"
};

export async function fetchAndParseFeed(
  source: any,
  opts: FetchFeedOptions = {}
): Promise<FetchFeedResult> {
  const { timeoutMs = 10_000, retries = 1 } = opts;
  try {
    const feed = await fetchWithRetry(source.url, retries, timeoutMs);

    const articles = (feed.items || [])
      .filter((item: any) => item.link && item.title?.trim())
      .slice(0, 10)
      .map((item: any) => {
        const content = item["content:encoded"] || item.content || item.summary || "";
        return {
          id: `${source.id}-${item.guid || item.link || item.title}`,
          sourceId: source.id,
          sourceName: source.name,
          title: item.title.trim(),
          link: item.link,
          pubDate: normalizeDate(item),
          content,
          contentSnippet: extractSnippet(item),
          region: source.region || source.category || "Global",
          country: source.country || "Global",
          category: source.category,
          image: extractImage(item, content),
        };
      });
    return { ok: true, articles };
  } catch (error: any) {
    const kind =
      error?.name === "AbortError" || error?.code === "ETIMEDOUT" || error?.message?.includes("timeout")
        ? "TIMEOUT"
        : error?.code === "ENOTFOUND" || error?.code === "EAI_AGAIN"
        ? "DNS"
        : error?.statusCode
        ? `HTTP ${error.statusCode}`
        : "PARSE";
    console.error(`[RSS] ${kind} ${source.name}: ${error?.message || error}`);
    return { ok: false, articles: [], errorKind: kind };
  }
}

export async function extractArticleContent(
  url: string
): Promise<{ title: string; content: string; source: string }> {
  // SSRF guard — only fetch public http(s) URLs.
  if (!isFetchableUrl(url)) {
    return {
      title: "Invalid link",
      content: "This link cannot be opened.",
      source: url,
    };
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10_000);
  try {
    const res = await fetch(url, { headers: BROWSER_HEADERS, signal: ctrl.signal });
    // Re-validate the FINAL url after redirects — a public URL can 302 to an
    // internal target, which the pre-fetch isFetchableUrl() check wouldn't catch.
    if (res.url && res.url !== url && !isFetchableUrl(res.url)) {
      return {
        title: "Invalid link",
        content: "This link cannot be opened.",
        source: url,
      };
    }
    // Cap the body we read so a huge/slow response can't exhaust memory.
    const raw = await res.text();
    const html = raw.length > 2_000_000 ? raw.slice(0, 2_000_000) : raw;
    const $ = cheerio.load(html);

    $("script, style, nav, footer, header, aside, .ad, .advertisement").remove();

    const title =
      $("h1").first().text().trim() || $("title").first().text().trim();
    const content =
      $("article").text() ||
      $(".article-body").text() ||
      $("main").text() ||
      $("body").text();

    return {
      title: title || "Article",
      content:
        content.replace(/\s+/g, " ").trim().substring(0, 8000) ||
        "Unable to extract full article content. Please use the external link.",
      source: url,
    };
  } catch {
    return {
      title: "Error loading article",
      content:
        "We could not fetch the full article content due to network or paywall restrictions. You can still open the original link.",
      source: url,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Validate that a submitted URL is a reachable, parseable RSS/Atom feed — WITHOUT
 * letting rss-parser make its own (unguarded, redirect-following) request. We fetch
 * the text ourselves through the SSRF-hardened fetchFeedText (post-redirect re-check)
 * after a strict DNS-resolving guard, then parse the text in memory.
 */
export async function validateFeedUrl(url: string): Promise<boolean> {
  if (!(await isFetchableUrlStrict(url))) return false;
  try {
    const text = await fetchFeedText(url, 10_000);
    const parsed = await parser.parseString(text);
    return Array.isArray(parsed.items); // a real feed exposes an items array
  } catch {
    return false;
  }
}
