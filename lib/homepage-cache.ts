import { prisma } from "./prisma";
import { ALL_SOURCES, GROUP_ORDER, SourceGroup } from "./sources-expanded";
import { fetchAndParseFeed } from "./rss";
import {
  loadHealth,
  saveHealth,
  isDue,
  recordSuccess,
  recordFailure,
} from "./source-health";
import { isPaywalled } from "./paywall";
import { generateStorySlug } from "./slug";

const HOMEPAGE_CACHE_KEY = "homepage_feed";

export interface CachedHomepage {
  articles: any[];
  /** Latest items from reputable sources, recency-first — powers the Breaking tab. */
  breaking: any[];
  generatedAt: string;
}

let isHomepageRefreshing = false;
let isContentRefreshing = false;

/**
 * Runs tasks through a global concurrency pool, up to `limit` at a time.
 * Stops STARTING new tasks once `deadlineMs` (epoch ms) passes — already-running
 * tasks finish, but we never block the whole job waiting on the slowest feeds.
 * Returns every settled result (failures resolve to null) collected so far.
 */
function runWithConcurrency<T>(
  tasks: (() => Promise<T>)[],
  limit: number,
  deadlineMs: number
): Promise<(T | null)[]> {
  const results: (T | null)[] = new Array(tasks.length).fill(null);
  let index = 0;
  let active = 0;

  return new Promise((resolve) => {
    const launch = () => {
      // Stop scheduling new work once we've dispatched everything or hit the deadline.
      while (active < limit && index < tasks.length && Date.now() < deadlineMs) {
        const currentIndex = index++;
        active++;
        tasks[currentIndex]()
          .then((result) => {
            results[currentIndex] = result;
          })
          .catch(() => {
            results[currentIndex] = null;
          })
          .finally(() => {
            active--;
            if (active === 0 && (index >= tasks.length || Date.now() >= deadlineMs)) {
              resolve(results);
            } else {
              launch();
            }
          });
      }
      // Nothing left to launch and nothing running → done.
      if (active === 0) resolve(results);
    };
    launch();
  });
}

/**
 * Generates a fresh, diversified homepage feed (~200 articles)
 * and stores it in the database. Final order is shuffled for per-refresh variety.
 */
export interface GenerateCacheOptions {
  /** How long to spend fetching feeds before building the cache from what returned. */
  budgetMs?: number;
  /** Per-feed network timeout. */
  perFeedTimeoutMs?: number;
  /**
   * Shuffle source order before fetching. With a short budget this rotates which
   * feeds get sampled each run, so frequent crons cover the whole list over time
   * instead of always hitting the same first N sources.
   */
  shuffleSources?: boolean;
  /**
   * How many feeds to fetch+parse at once. Kept low on purpose: each concurrent
   * fetch holds a full XML document plus parser intermediates in memory, so high
   * concurrency OOMs small containers. 6 is comfortably safe and
   * still fast enough to fill the cache within the budget.
   */
  concurrency?: number;
  /**
   * Optional cap on how many sources to fetch in a single run. Default 0 = no cap:
   * the catalog is now a curated ~135-source English core (not 856), so we fetch
   * every *due* source each run for full fresh coverage. Failing feeds are skipped
   * by the health backoff (see lib/source-health.ts), keeping load low.
   */
  maxSources?: number;
}

export async function generateAndStoreHomepageCache(
  opts: GenerateCacheOptions = {}
): Promise<CachedHomepage | null> {
  const {
    budgetMs = 200_000,
    perFeedTimeoutMs = 7_000,
    shuffleSources = true,
    concurrency = 6,
    maxSources = 0,
  } = opts;

  if (isHomepageRefreshing) {
    console.log("[HomepageCache] Homepage cache refresh already in progress, skipping.");
    return null;
  }

  isHomepageRefreshing = true;
  console.log(`[HomepageCache] Starting homepage cache generation (budget ${budgetMs}ms)...`);

  try {
    // Health-gated source selection: enabled, English, and "due" (healthy feeds are
    // always due; failing feeds are skipped until their backoff window elapses).
    const health = await loadHealth();
    const now = Date.now();
    let sourcesToFetch = ALL_SOURCES.filter(
      s => s.enabled && s.lang === "en" && isDue(health[s.id], now)
    );
    if (shuffleSources) sourcesToFetch = shuffleArray(sourcesToFetch);
    if (maxSources > 0 && sourcesToFetch.length > maxSources) {
      sourcesToFetch = sourcesToFetch.slice(0, maxSources);
    }
    console.log(`[HomepageCache] ${sourcesToFetch.length}/${ALL_SOURCES.length} sources due this run.`);

    // Fetch feeds through one global pool with an overall deadline so the job
    // reliably finishes inside its time budget. Each task returns its source so we
    // can record per-source health (success resets backoff; failure advances it).
    const FETCH_DEADLINE_MS = now + budgetMs;
    const tasks = sourcesToFetch.map(source => async () => {
      const res = await fetchAndParseFeed(source, { timeoutMs: perFeedTimeoutMs, retries: 0 });
      return { source, ...res };
    });

    const results = await runWithConcurrency(tasks, concurrency, FETCH_DEADLINE_MS);

    // Record health outcomes for every source we actually attempted this run.
    for (const r of results) {
      if (!r) continue; // not reached before the deadline — leave health untouched
      if (r.ok) recordSuccess(health, r.source.id);
      else recordFailure(health, r.source.id, r.errorKind || "ERROR", now);
    }
    await saveHealth(health).catch(err =>
      console.warn("[HomepageCache] Could not persist source health:", err)
    );

    // Collect articles, tagging each with its source group + reputable flag for
    // priority ordering and the Breaking slice.
    const allArticles: any[] = [];
    for (const r of results) {
      if (!r || !r.ok) continue;
      for (const a of r.articles) {
        allArticles.push({ ...a, group: r.source.group, reputable: !!r.source.reputable });
      }
    }

    // Deduplicate by link
    const seen = new Set<string>();
    const uniqueArticles = allArticles.filter(a => {
      if (seen.has(a.link)) return false;
      seen.add(a.link);
      return true;
    });

    // If live feeds returned fewer than 150 articles, pad with random historical records
    // from the imported archive so infinite scroll has content. Fillers are kept separate
    // and appended LAST so they never outrank fresh news in the priority ordering.
    const fillers: any[] = [];
    if (uniqueArticles.length < 150) {
      const needed = 200 - uniqueArticles.length;
      console.log(`[HomepageCache] Only ${uniqueArticles.length} live articles — padding with up to ${needed} historical records...`);
      try {
        const historical = await prisma.$queryRaw<any[]>`
          SELECT a.id, a.title, a.link, a."pubDate", a."contentSnippet", a.image, a.category, s.name as "sourceName"
          FROM "Article" a
          JOIN "Source" s ON a."sourceId" = s.id
          WHERE a."pubDate" < '2021-01-01'::timestamp
          ORDER BY RANDOM()
          LIMIT ${needed}
        `;
        for (const h of historical) {
          const link = h.link;
          if (seen.has(link)) continue;
          seen.add(link);
          fillers.push({
            id: h.id,
            sourceName: h.sourceName,
            title: h.title,
            link,
            pubDate: h.pubDate instanceof Date ? h.pubDate.toISOString() : String(h.pubDate),
            contentSnippet: h.contentSnippet || '',
            image: h.image || null,
            category: h.category || 'World News',
          });
        }
        console.log(`[HomepageCache] Added ${fillers.length} historical articles as fillers.`);
      } catch (err) {
        console.warn('[HomepageCache] Historical filler query failed (no data imported yet?):', err);
      }
    }

    // Priority-weighted blend: diversify + shuffle within each group, then concatenate
    // in GROUP_ORDER (general first → … → regional). Fillers go last. Cap ~200.
    const orderedLive = orderByGroup(uniqueArticles);
    const finalList = [...orderedLive, ...fillers].slice(0, 200);

    const toLightweight = (article: any) => ({
      id: article.id,
      sourceName: article.sourceName,
      title: article.title,
      link: article.link,
      pubDate: article.pubDate,
      contentSnippet: article.contentSnippet,
      image: article.image || null, // only the image from the RSS feed (if any)
      category: article.category,
      isPaywall: isPaywalled(article.link, article.contentSnippet),
    });

    // Breaking slice: most recent items from reputable sources, newest first.
    const breaking = uniqueArticles
      .filter(a => a.reputable)
      .sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime())
      .slice(0, 30)
      .map(toLightweight);

    const cache: CachedHomepage = {
      articles: finalList.map(toLightweight),
      breaking,
      generatedAt: new Date().toISOString(),
    };

    // Store lightweight cache in database
    await prisma.systemSetting.upsert({
      where: { key: HOMEPAGE_CACHE_KEY },
      update: { value: JSON.stringify(cache) },
      create: {
        key: HOMEPAGE_CACHE_KEY,
        value: JSON.stringify(cache),
      },
    });

    console.log(`[HomepageCache] Cache updated: ${cache.articles.length} articles, ${breaking.length} breaking.`);

    // Persist story snapshots (async, best-effort — never blocks or fails the cache write).
    // Snapshots power /story/[slug] SEO pages, the dynamic sitemap, and trending.
    // We cap to articles that have a title (always true) and limit to 200 max.
    saveStorySnapshots(cache.articles).catch(err =>
      console.warn("[HomepageCache] Snapshot save error (non-fatal):", err)
    );

    return cache;

  } catch (error) {
    console.error("[HomepageCache] Failed to generate cache:", error);
    return null;
  } finally {
    isHomepageRefreshing = false;
  }
}

/**
 * Gets the current cached homepage (or null if none exists).
 *
 * Backfills the `isPaywall` flag for articles that were cached before
 * the paywall-detection feature was deployed (those entries have
 * `isPaywall: undefined`).  The check is cheap — URL-only, no network.
 */
export async function getHomepageCache(): Promise<CachedHomepage | null> {
  const setting = await prisma.systemSetting.findUnique({
    where: { key: HOMEPAGE_CACHE_KEY },
  });

  if (!setting) return null;

  try {
    const cached = JSON.parse(setting.value) as CachedHomepage;

    // Backfill: any article missing the flag gets it computed now.
    // This is a no-op once all caches are regenerated post-v1.4 deploy.
    const fill = (a: any) => ({
      ...a,
      isPaywall: (a.isPaywall != null) ? a.isPaywall : isPaywalled(a.link, a.contentSnippet),
    });
    cached.articles = (cached.articles ?? []).map(fill);
    cached.breaking = (cached.breaking ?? []).map(fill);

    return cached;
  } catch {
    return null;
  }
}

/**
 * Priority-weighted blend.
 *
 * Buckets articles by source `group`, then builds the feed in two passes so general
 * news leads while every group is still represented (no single group can fill the feed):
 *   - Primary pass: up to 2 articles per source, walked in GROUP_ORDER
 *     (general → technology → sports → politics → business → science → regional).
 *   - Overflow pass: the remaining articles (3rd+ per source), same group order, fill
 *     out the rest of the 200 slots.
 * Source order within a group is shuffled each run so the feed feels fresh.
 */
function orderByGroup(articles: any[]): any[] {
  // group -> (sourceName -> articles, recency-sorted)
  const byGroup = new Map<SourceGroup, Map<string, any[]>>();
  for (const a of articles) {
    const g = (a.group as SourceGroup) ?? "regional";
    if (!byGroup.has(g)) byGroup.set(g, new Map());
    const bySource = byGroup.get(g)!;
    if (!bySource.has(a.sourceName)) bySource.set(a.sourceName, []);
    bySource.get(a.sourceName)!.push(a);
  }
  for (const bySource of byGroup.values()) {
    for (const list of bySource.values()) {
      list.sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime());
    }
  }

  const primary: any[] = [];
  const overflow: any[] = [];
  const MAX_PER_SOURCE = 2;

  for (const g of GROUP_ORDER) {
    const bySource = byGroup.get(g);
    if (!bySource) continue;
    const sources = shuffleArray(Array.from(bySource.keys()));
    // Primary: round-robin up to MAX_PER_SOURCE per source.
    for (let round = 0; round < MAX_PER_SOURCE; round++) {
      for (const s of sources) {
        const item = bySource.get(s)![round];
        if (item) primary.push(item);
      }
    }
    // Overflow: everything past MAX_PER_SOURCE, kept in this group's slot of the order.
    for (const s of sources) {
      const list = bySource.get(s)!;
      for (let i = MAX_PER_SOURCE; i < list.length; i++) overflow.push(list[i]);
    }
  }

  return [...primary, ...overflow];
}

/**
 * Upserts up to 200 articles as StorySnapshots.
 * Uses individual upserts run concurrently in small batches to avoid DB overload.
 * Existing rows keep their likeCount; only metadata is refreshed.
 */
async function saveStorySnapshots(articles: any[]): Promise<void> {
  const BATCH = 20;
  const items = articles.slice(0, 200);
  for (let i = 0; i < items.length; i += BATCH) {
    const chunk = items.slice(i, i + BATCH);
    await Promise.all(chunk.map(a => {
      const slug = generateStorySlug(a.title, a.link);
      const pubDate = a.pubDate ? (() => { try { return new Date(a.pubDate); } catch { return null; } })() : null;
      return prisma.storySnapshot.upsert({
        where: { url: a.link },
        update: {
          slug,
          title: a.title,
          excerpt: a.contentSnippet || null,
          imageUrl: a.image || null,
          source: a.sourceName || null,
          pubDate: pubDate && !isNaN(pubDate.getTime()) ? pubDate : null,
          category: a.category || null,
          isPaywall: !!a.isPaywall,
          snapAt: new Date(),
        },
        create: {
          slug,
          url: a.link,
          title: a.title,
          excerpt: a.contentSnippet || null,
          imageUrl: a.image || null,
          source: a.sourceName || null,
          pubDate: pubDate && !isNaN(pubDate.getTime()) ? pubDate : null,
          category: a.category || null,
          isPaywall: !!a.isPaywall,
        },
      }).catch(() => null); // individual failures silently dropped
    }));
  }
  console.log(`[HomepageCache] Saved/updated ${items.length} story snapshots.`);
}

/** Fisher-Yates shuffle (server) */
function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Lightweight content update — only text and links.
 * Runs frequently (every 1 minute) to keep the database fresh.
 */
export async function updateContentDatabase(): Promise<void> {
  if (isContentRefreshing) {
    return;
  }

  isContentRefreshing = true;

  try {
    console.log("[ContentUpdate] Running lightweight content refresh (text + links only)...");

    const sourcesToFetch = ALL_SOURCES.filter(s => s.enabled && s.lang === "en");
    const tasks = sourcesToFetch.map(source => async () => {
      const res = await fetchAndParseFeed(source, { timeoutMs: 7_000, retries: 0 });
      return res.ok ? res.articles : [];
    });

    const results = await runWithConcurrency(tasks, 6, Date.now() + 240_000);
    const allArticles: any[] = [];
    results.forEach(items => { if (items) allArticles.push(...items); });

    // Deduplicate
    const seen = new Set();
    const unique = allArticles.filter(a => {
      if (seen.has(a.link)) return false;
      seen.add(a.link);
      return true;
    });

    // Resolve all source names in ONE query instead of one findFirst per article.
    const sourceNames = Array.from(new Set(unique.map(a => a.sourceName).filter(Boolean)));
    const dbSources = await prisma.source.findMany({
      where: { name: { in: sourceNames } },
      select: { id: true, name: true },
    });
    const sourceIdByName = new Map(dbSources.map(s => [s.name, s.id]));

    // Upsert only lightweight fields, in small parallel batches.
    let updatedCount = 0;
    const BATCH = 20;
    const upsertable = unique.filter(a => sourceIdByName.has(a.sourceName));
    for (let i = 0; i < upsertable.length; i += BATCH) {
      const chunk = upsertable.slice(i, i + BATCH);
      const settled = await Promise.all(chunk.map(art =>
        prisma.article.upsert({
          where: { link: art.link },
          update: {
            title: art.title,
            contentSnippet: art.contentSnippet,
            pubDate: new Date(art.pubDate),
            image: art.image || null,
          },
          create: {
            link: art.link,
            title: art.title,
            contentSnippet: art.contentSnippet,
            pubDate: new Date(art.pubDate),
            image: art.image || null,
            sourceId: sourceIdByName.get(art.sourceName)!,
          },
        }).then(() => true).catch(() => false)
      ));
      updatedCount += settled.filter(Boolean).length;
    }

    console.log(`[ContentUpdate] Updated ${updatedCount} articles (text + links).`);
  } catch (err) {
    console.error("[ContentUpdate] Error during content refresh:", err);
  } finally {
    isContentRefreshing = false;
  }
}

let backgroundTasksStarted = false;

/**
 * Starts background tasks. Idempotent — safe to call from multiple route modules;
 * the scheduler is only ever installed once per process.
 *
 * - Always: auto-warms the cache if it's empty (covers fresh deploys / cold starts).
 * - Persistent hosts (containers, VPS, local `next start`/`next dev`): runs a
 *   NATIVE in-process refresh on a timer — no external scheduler needed. Interval is
 *   `REFRESH_INTERVAL_MINUTES` (default 5).
 * - Serverless hosts: does NOT schedule — `setInterval` can't survive between
 *   invocations there, so freshness comes from an external call to
 *   `GET /api/cron/refresh` from any external scheduler. See README.md.
 */
export function startBackgroundTasks() {
  if (backgroundTasksStarted) return;
  backgroundTasksStarted = true;

  console.log("[BackgroundTasks] Starting...");

  // Auto-warm cache if empty (useful on cold starts / fresh deploys)
  getHomepageCache()
    .then(existing => {
      if (!existing) {
        console.log("[BackgroundTasks] No cache found — triggering one-time homepage cache generation...");
        generateAndStoreHomepageCache({ budgetMs: 120_000 }).catch(err =>
          console.error("[BackgroundTasks] Auto cache generation error:", err)
        );
      }
    })
    .catch(() => {});

  const isServerless = !!process.env.VERCEL;

  if (isServerless) {
    console.log("[BackgroundTasks] Serverless host — native scheduler disabled (use an external cron service).");
    return;
  }

  // Persistent host: refresh the homepage cache natively on a timer.
  const intervalMin = Number(process.env.REFRESH_INTERVAL_MINUTES) || 15;
  console.log(`[BackgroundTasks] Persistent host — native homepage refresh every ${intervalMin} min.`);

  setInterval(() => {
    generateAndStoreHomepageCache({ budgetMs: 120_000 }).catch(err =>
      console.error("[BackgroundTasks] Scheduled refresh error:", err)
    );
  }, intervalMin * 60 * 1000);
}
