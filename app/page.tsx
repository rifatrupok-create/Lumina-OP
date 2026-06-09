"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { PublicSubmitModal } from "@/components/PublicSubmitModal";
import { ReadingSettings } from "@/components/ReadingSettings";
import { Logo } from "@/components/Logo";
import { RefreshCw, Plus, Heart, AlertTriangle, Search, X, Home, ChevronUp, ChevronDown, TrendingUp, Lock } from "lucide-react";
import { WidgetStrip } from "@/components/WidgetStrip";
import { DesktopSidebar } from "@/components/DesktopSidebar";
import { GridCard } from "@/components/DesktopCards";
import { HeroCarousel } from "@/components/HeroCarousel";
import { WorldClocks } from "@/components/WorldClocks";
import { toast } from "sonner";
import { ALL_SOURCES } from "@/lib/sources-expanded";
import { APP_NAME } from "@/lib/brand";

interface Article {
  id: string;
  sourceName: string;
  title: string;
  link: string;
  pubDate: string;
  contentSnippet: string;
  image?: string | null;
  category?: string;
  isPaywall?: boolean;
}

interface TrendingArticle {
  slug: string;
  url: string;
  title: string;
  excerpt?: string | null;
  imageUrl?: string | null;
  source?: string | null;
  pubDate?: string | null;
  category?: string | null;
  isPaywall: boolean;
  likeCount: number;
}

interface CustomSource {
  id: string;
  name: string;
}

// ── Relative time ────────────────────────────────────────────────────────────
function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60_000);
  const h = Math.floor(diff / 3_600_000);
  const d = Math.floor(diff / 86_400_000);
  if (m < 2)  return "just now";
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  if (d === 1) return "yesterday";
  if (d < 7)  return `${d}d ago`;
  return new Date(dateStr).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

// ── Freshness sort ───────────────────────────────────────────────────────────
// Groups articles into 4 time buckets (<6h, 6-24h, 24-72h, 72h+), shuffles
// within each bucket, then interleaves using weighted random selection so newer
// articles lead but the ordering changes on every call — giving the feed a
// "fresh" feel on both manual and silent refreshes.
function applyFreshnessSort(articles: Article[]): Article[] {
  const now = Date.now();
  const buckets: Article[][] = [[], [], [], []];

  for (const a of articles) {
    const age = now - new Date(a.pubDate).getTime();
    const i = age < 6 * 3_600_000 ? 0 : age < 24 * 3_600_000 ? 1 : age < 72 * 3_600_000 ? 2 : 3;
    buckets[i].push(a);
  }

  // Fisher-Yates shuffle within each bucket
  for (const b of buckets) {
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
  }

  // Weighted interleave: ~55% from <6h, ~27% from 6-24h, ~12% from 24-72h, ~6% from 72h+
  const weights = [0.55, 0.27, 0.12, 0.06];
  const ptrs = [0, 0, 0, 0];
  const result: Article[] = [];

  while (result.length < articles.length) {
    const r = Math.random();
    let cumulative = 0;
    let chosen = -1;
    for (let b = 0; b < 4; b++) {
      cumulative += weights[b];
      if (r < cumulative && ptrs[b] < buckets[b].length) { chosen = b; break; }
    }
    if (chosen === -1 || ptrs[chosen] >= buckets[chosen].length) {
      chosen = buckets.findIndex((bkt, i) => ptrs[i] < bkt.length);
      if (chosen === -1) break;
    }
    result.push(buckets[chosen][ptrs[chosen]++]);
  }
  return result;
}

export default function Lumina() {
  const [allArticles, setAllArticles] = useState<Article[]>([]);
  const [breaking, setBreaking] = useState<Article[]>([]);
  const [displayArticles, setDisplayArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showManageSources, setShowManageSources] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  // Followed sources for the "For You" tab (localStorage only)
  const [mySources, setMySources] = useState<CustomSource[]>([]);
  const [activeFeed, setActiveFeed] = useState<"all" | "breaking" | "mine" | "trending">(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('lumina_active_feed') as "all" | "breaking" | "mine" | "trending" | null;
      if (saved && ['all', 'breaking', 'mine', 'trending'].includes(saved)) return saved;
    }
    return "all";
  });

  // Search
  const [searchQuery, setSearchQuery] = useState("");

  // Refresh elapsed-time counter
  const [refreshElapsed, setRefreshElapsed] = useState(0);
  const refreshTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Mobile: infinite scroll with 18 initial
  const [visibleCount, setVisibleCount] = useState(18);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  // Desktop: show 50 initially, load 35 more per click — independent of mobile count
  const [desktopVisibleCount, setDesktopVisibleCount] = useState(50);

  // Ticker pause state (primarily for mobile UX — tap the ticker to pause/resume)
  const [tickerPaused, setTickerPaused] = useState(false);

  // Freshness-sorted version of allArticles — recomputed on every data load/refresh
  const [shuffledArticles, setShuffledArticles] = useState<Article[]>([]);

  // Active category filter (null = All; "🔒 Paywalled" is a synthetic special value)
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  // Trending tab state
  const [trendingArticles, setTrendingArticles] = useState<TrendingArticle[]>([]);
  const [trendingLoading, setTrendingLoading] = useState(false);
  const trendingLoadedRef = useRef(false);

  // Article likes — liked URLs tracked in localStorage; counts returned by API
  const [likedArticles, setLikedArticles] = useState<Set<string>>(new Set());
  const [likeCounts, setLikeCounts] = useState<Map<string, number>>(new Map());

  // Ticker dismissal — session-only (resets on page reload automatically).
  // Also resets when a new breaking news item appears at the top of the list.
  const [tickerDismissed, setTickerDismissed] = useState(false);
  const dismissedAtLinkRef = useRef<string>("");

  const dismissTicker = () => {
    setTickerDismissed(true);
    dismissedAtLinkRef.current = breaking[0]?.link ?? "";
  };

  // Re-show ticker if breaking news has updated since the user dismissed it
  useEffect(() => {
    if (tickerDismissed && breaking.length > 0) {
      if (breaking[0].link !== dismissedAtLinkRef.current) {
        setTickerDismissed(false);
        dismissedAtLinkRef.current = "";
      }
    }
  }, [breaking, tickerDismissed]);

  // 8 most-recently-published articles for the sidebar "Latest" widget
  const latestArticles = useMemo(() =>
    [...allArticles]
      .sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime())
      .slice(0, 8)
  , [allArticles]);

  // Derive available categories from the CURRENT tab's article pool, sorted by frequency.
  // For "mine" we use the followed-source subset so chips never show empty categories.
  // "🔒 Paywalled" is a synthetic chip injected when any article in the pool is paywalled.
  const availableCategories = useMemo(() => {
    if (activeFeed === "trending") return [];
    let pool = allArticles;
    if (activeFeed === "breaking") {
      pool = breaking;
    } else if (activeFeed === "mine" && mySources.length > 0) {
      const names = mySources.map(s => s.name.toLowerCase());
      pool = allArticles.filter(a => names.some(n => a.sourceName.toLowerCase().includes(n)));
    }
    const counts = new Map<string, number>();
    pool.forEach(a => {
      if (a.category) counts.set(a.category, (counts.get(a.category) || 0) + 1);
    });
    // No hard cap — show every category that actually has articles in the current
    // pool, sorted by frequency (most-represented first).
    // The mobile chip strip scrolls horizontally; the sidebar scrolls vertically;
    // both handle 20+ categories without clutter.
    const cats = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([cat]) => cat);
    // Synthetic paywall chip — pinned to the front so it's always reachable
    if (pool.some(a => a.isPaywall)) cats.unshift("🔒 Paywalled");
    return cats;
  }, [allArticles, breaking, activeFeed, mySources]);

  // Scroll-to-top FAB — appears after scrolling past 400px
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 400);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Load followed sources from localStorage. The storage key is brand-independent
  // (it's an internal key, not user-visible) so it stays stable across deployments.
  useEffect(() => {
    try {
      const saved = localStorage.getItem("lumina_my_sources");
      if (saved) setMySources(JSON.parse(saved));
    } catch {
      // Corrupt value — reset to empty rather than crashing the mount
      localStorage.removeItem("lumina_my_sources");
    }
  }, []);

  const saveMySources = (sources: CustomSource[]) => {
    setMySources(sources);
    localStorage.setItem("lumina_my_sources", JSON.stringify(sources));
  };

  // Load liked article URLs from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("lumina_liked");
      if (saved) setLikedArticles(new Set(JSON.parse(saved) as string[]));
    } catch {
      localStorage.removeItem("lumina_liked");
    }
  }, []);

  /** Toggle like on an article. IP-rate-limited server-side; one like per IP per article. */
  const likeArticle = async (url: string) => {
    // Optimistic update
    const alreadyLiked = likedArticles.has(url);
    const currentCount = likeCounts.get(url) ?? 0;

    setLikedArticles(prev => {
      const next = new Set(prev);
      alreadyLiked ? next.delete(url) : next.add(url);
      return next;
    });
    setLikeCounts(prev => {
      const next = new Map(prev);
      next.set(url, Math.max(0, alreadyLiked ? currentCount - 1 : currentCount + 1));
      return next;
    });

    try {
      const res = await fetch("/api/like", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      if (!res.ok) throw new Error("Like failed");
      const data = await res.json();

      setLikedArticles(prev => {
        const next = new Set(prev);
        data.liked ? next.add(url) : next.delete(url);
        // Persist up to 500 liked URLs
        try {
          localStorage.setItem("lumina_liked", JSON.stringify([...next].slice(0, 500)));
        } catch {}
        return next;
      });
      setLikeCounts(prev => {
        const next = new Map(prev);
        next.set(url, data.likeCount ?? 0);
        return next;
      });
    } catch {
      // Revert optimistic update on failure
      setLikedArticles(prev => {
        const next = new Set(prev);
        alreadyLiked ? next.add(url) : next.delete(url);
        return next;
      });
      setLikeCounts(prev => {
        const next = new Map(prev);
        next.set(url, currentCount);
        return next;
      });
    }
  };

  /** Load trending articles (once per session, refreshed when tab is re-opened after 5 min). */
  const trendingLoadedAtRef = useRef(0);
  const loadTrending = async (force = false) => {
    if (trendingLoadedRef.current && !force) return;
    trendingLoadedRef.current = true;
    setTrendingLoading(true);
    try {
      const res = await fetch("/api/trending?limit=30&days=7", { cache: "no-store" });
      const data = await res.json();
      setTrendingArticles(data.stories || []);
      trendingLoadedAtRef.current = Date.now();
    } catch {
      // Keep whatever was loaded before, but surface the failure if the tab is empty
      if (trendingArticles.length === 0) {
        toast.error("Couldn't load trending stories — try again in a moment");
      }
    }
    setTrendingLoading(false);
  };

  // Start/stop elapsed-seconds counter while a manual refresh is running
  useEffect(() => {
    if (isRefreshing) {
      setRefreshElapsed(0);
      refreshTimerRef.current = setInterval(() => {
        setRefreshElapsed(s => s + 1);
      }, 1000);
    } else {
      if (refreshTimerRef.current) {
        clearInterval(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
      setRefreshElapsed(0);
    }
    return () => {
      if (refreshTimerRef.current) clearInterval(refreshTimerRef.current);
    };
  }, [isRefreshing]);

  // Fast initial load from pre-rendered homepage cache.
  // If cache is empty (fresh deployment), auto-start a refresh — no user click needed.
  const loadHomepage = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/homepage");
      const data = await res.json();
      const articles = data.articles || [];
      setAllArticles(articles);
      setBreaking(data.breaking || []);
      setLastUpdated(data.generatedAt || null);

      if (articles.length === 0) {
        // Slight delay so state settles before refresh polling starts
        setTimeout(() => refreshFeeds(), 300);
      }
    } catch (e) {
      console.error("Failed to load homepage cache", e);
      toast.error("Couldn't load the feed — check your connection and try Refresh");
    }
    setLoading(false);
  };

  // Refresh = instant. Re-read the latest cache (kept fresh server-side by the
  // background cron) and reshuffle the deck so it feels new. Setting allArticles
  // re-runs the diversify+shuffle effect below, so no manual reshuffle needed.
  //
  // `silent` (used by the idle auto-refresh) skips the toast and the scroll-to-top
  // so it never disrupts the reader — it just swaps in fresh content quietly.
  //
  // Only on a cold start (empty cache, e.g. a brand-new deploy) do we fall back
  // to a real server-side RSS sweep via /api/refresh and wait for it.
  const refreshFeeds = async ({ silent = false }: { silent?: boolean } = {}) => {
    if (refreshingRef.current) return; // re-entrancy guard — never run two sweeps at once
    refreshingRef.current = true;
    setIsRefreshing(true);
    try {
      const res = await fetch("/api/homepage", { cache: "no-store" });
      const data = await res.json();
      const articles: Article[] = data.articles || [];

      if (articles.length > 0) {
        setAllArticles(articles);
        setBreaking(data.breaking || []);
        setLastUpdated(data.generatedAt || new Date().toISOString());
        setVisibleCount(18);
        if (!silent) {
          window.scrollTo({ top: 0, behavior: "smooth" });
          toast.success("Feed refreshed");
        }
        return;
      }

      // Cold start — generate the cache on the server (deadline-bounded, awaited).
      const gen = await fetch("/api/refresh", { method: "POST" });
      const genData = await gen.json().catch(() => ({}));

      if (genData.articles?.length > 0) {
        setAllArticles(genData.articles);
        setLastUpdated(genData.generatedAt || new Date().toISOString());
        setVisibleCount(18);
        if (!silent) {
          window.scrollTo({ top: 0, behavior: "smooth" });
          toast.success("Feed loaded");
        }
      } else if (!silent) {
        toast.info("Still loading sources — try again in a moment");
      }
    } catch (e) {
      console.error("Refresh error:", e);
      if (!silent) toast.error("Couldn't refresh — check your connection");
    } finally {
      setIsRefreshing(false);
      refreshingRef.current = false;
    }
  };

  // Guards refreshFeeds against overlapping runs (manual click + idle timer + cold-start)
  const refreshingRef = useRef(false);

  // Always-current ref so the idle timer below calls the latest refreshFeeds
  // without needing to re-subscribe its listeners on every render.
  const refreshFeedsRef = useRef(refreshFeeds);
  refreshFeedsRef.current = refreshFeeds;

  // Reset the view to "home": top of the For You feed, no search filter.
  const goHome = () => {
    setSearchQuery("");
    setActiveFeed("all");
    setVisibleCount(18);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Auto-refresh after 5 minutes of inactivity (and when returning to the tab),
  // but only while near the top of the feed so we never yank a deep reader's
  // position. Any interaction resets the idle clock.
  useEffect(() => {
    const IDLE_MS = 5 * 60 * 1000;
    let lastActivity = Date.now();

    const markActivity = () => { lastActivity = Date.now(); };

    const maybeRefresh = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastActivity < IDLE_MS) return;
      if (window.scrollY > 400) { lastActivity = Date.now(); return; }
      lastActivity = Date.now();
      refreshFeedsRef.current({ silent: true });
    };

    const interval = setInterval(maybeRefresh, 30 * 1000);
    const onVisible = () => { maybeRefresh(); if (document.visibilityState === "visible") markActivity(); };

    const events = ["pointerdown", "keydown", "scroll", "touchstart", "mousemove"];
    events.forEach(e => window.addEventListener(e, markActivity, { passive: true }));
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearInterval(interval);
      events.forEach(e => window.removeEventListener(e, markActivity));
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  // Keyboard shortcuts (QoL)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore when focus is in any form control or editable element
      const t = e.target as HTMLElement | null;
      if (
        t instanceof HTMLInputElement ||
        t instanceof HTMLTextAreaElement ||
        t instanceof HTMLSelectElement ||
        t?.isContentEditable
      ) return;
      // Don't hijack browser/OS shortcuts
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        refreshFeeds();
      }

      if (e.key === '/' && !searchQuery) {
        e.preventDefault();
        // Focus the search input
        const searchInput = document.querySelector('input[type="search"]') as HTMLInputElement;
        searchInput?.focus();
      }

      // Quick tab switching
      if (e.key === '1') setActiveFeed("all");
      if (e.key === '2') setActiveFeed("breaking");
      if (e.key === '3') setActiveFeed("mine");
      if (e.key === '4') setActiveFeed("trending");
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [searchQuery]);

  // Load trending tab data when the user switches to it; force a refetch if the
  // last load is older than 5 minutes so returning readers see current rankings.
  useEffect(() => {
    if (activeFeed !== "trending") return;
    const stale = Date.now() - trendingLoadedAtRef.current > 5 * 60_000;
    loadTrending(stale);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFeed]);

  // Re-shuffle home feed whenever fresh data arrives (manual refresh or silent auto-refresh)
  useEffect(() => {
    if (allArticles.length > 0) setShuffledArticles(applyFreshnessSort([...allArticles]));
  }, [allArticles]);

  // Clear category filter when the user switches tabs
  useEffect(() => {
    setActiveCategory(null);
  }, [activeFeed]);

  // Reset pagination when feed data, filter, search query, or category changes
  useEffect(() => {
    setVisibleCount(18);
    setDesktopVisibleCount(50);
  }, [allArticles, activeFeed, mySources, searchQuery, activeCategory]);

  // Persist last active feed tab
  useEffect(() => {
    localStorage.setItem('lumina_active_feed', activeFeed);
  }, [activeFeed]);

  // Infinite scroll using IntersectionObserver — loads more as user approaches bottom.
  // We depend only on display length (changes on refresh/filter) to keep observer setup cheap.
  // The updater is functional so it never uses stale count for the actual increment.
  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry.isIntersecting) {
          setVisibleCount((c) => {
            const len = displayArticles.length; // fresh from render scope of last effect? safe via min anyway
            return c < len ? Math.min(c + 16, len) : c;
          });
        }
      },
      { rootMargin: "600px 0px" }
    );

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [displayArticles.length]);

  useEffect(() => {
    loadHomepage();
  }, []);

  // Filter & search
  useEffect(() => {
    // Search: match across full feed + breaking, recency-sorted, no category filter
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const pool = [...allArticles, ...breaking];
      const deduped = Array.from(new Map(pool.map(a => [a.link, a])).values());
      const matches = deduped.filter(a =>
        a.title.toLowerCase().includes(q) ||
        (a.contentSnippet ?? "").toLowerCase().includes(q) ||
        a.sourceName.toLowerCase().includes(q)
      );
      setDisplayArticles(
        matches.sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime())
      );
      return;
    }

    // Trending tab has its own data source — skip normal filter
    if (activeFeed === "trending") return;

    const applyCategory = (articles: Article[]) => {
      if (!activeCategory) return articles;
      if (activeCategory === "🔒 Paywalled") return articles.filter(a => a.isPaywall);
      return articles.filter(a => a.category === activeCategory);
    };

    // Breaking tab — newest first, optional category filter
    if (activeFeed === "breaking") {
      setDisplayArticles(applyCategory(breaking));
      return;
    }

    // For You — followed sources, freshness-sorted, optional category filter.
    // Always handled here (even when empty) so the home feed never bleeds through.
    if (activeFeed === "mine") {
      if (mySources.length === 0) { setDisplayArticles([]); return; }
      const names = mySources.map(s => s.name.toLowerCase());
      const mine = (shuffledArticles.length > 0 ? shuffledArticles : allArticles)
        .filter(a => names.some(n => a.sourceName.toLowerCase().includes(n)));
      setDisplayArticles(applyCategory(mine));
      return;
    }

    // Home — freshness-shuffled (different order each refresh), optional category filter
    const base = shuffledArticles.length > 0 ? shuffledArticles : allArticles;
    setDisplayArticles(applyCategory(base));
  }, [allArticles, shuffledArticles, breaking, activeFeed, mySources, searchQuery, activeCategory]);

  // Set lookup instead of scanning mySources for every rendered card (O(N×M) → O(N)).
  const followedNames = useMemo(
    () => new Set(mySources.map(s => s.name.toLowerCase())),
    [mySources]
  );
  const isFollowing = (sourceName: string) => followedNames.has(sourceName.toLowerCase());

  // Breaking ticker — only articles published in the last 60 minutes.
  // Stale items drop off automatically so the ticker stays genuinely current.
  const TICKER_MAX_AGE_MS = 60 * 60_000; // 60 minutes
  const breakingNews = breaking
    .filter(a => Date.now() - new Date(a.pubDate).getTime() < TICKER_MAX_AGE_MS)
    .slice(0, 10);
  const hasBreakingNews = breakingNews.length > 0;
  // hasRecentBreaking: we've already filtered to <60 min, so any remaining item qualifies.
  const hasRecentBreaking = hasBreakingNews;

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)]">
      {/* Top progress bar — sweeping glow during refresh */}
      {isRefreshing && (
        <div className="fixed top-0 left-0 right-0 z-[200] h-[2px] bg-[var(--color-accent)]/20 overflow-hidden pointer-events-none">
          <div className="absolute inset-y-0 w-1/3 bg-[var(--color-accent)] animate-loading-sweep" />
        </div>
      )}

      {/* Elegant, Minimal Header */}
      <header className="sticky top-0 z-50 border-b border-[var(--color-border)] bg-[var(--color-card)]/95 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={goHome}
              className="flex items-center gap-2.5 -ml-1 px-1 rounded-lg hover:opacity-80 transition"
              aria-label={`${APP_NAME} home`}
              title="Back to top"
            >
              <Logo className="w-8 h-8 text-[var(--color-accent)]" />
              <div className="font-semibold text-[21px] tracking-[-0.6px]">{APP_NAME}</div>

            </button>

          </div>

          <div className="flex items-center gap-1.5">
            {/* Submit Source — desktop only; mobile users access via footer */}
            <button
              onClick={() => setShowSubmitModal(true)}
              className="hidden sm:flex items-center gap-2 px-3.5 h-9 text-sm rounded-full border border-[var(--color-border)] hover:bg-[var(--color-card)] active:bg-[var(--color-border)] transition"
            >
              <Plus className="w-4 h-4" /> Submit Source
            </button>

            {/* Following — desktop only; mobile users use the ♥ button on each card */}
            <button
              onClick={() => setShowManageSources(true)}
              className="hidden sm:flex items-center gap-2 px-3.5 h-9 text-sm rounded-full border border-[var(--color-border)] hover:bg-[var(--color-card)] active:bg-[var(--color-border)] transition"
            >
              Following
            </button>

            <ThemeToggle />

            <ReadingSettings />

            {/* Refresh — icon only on mobile, full text on desktop */}
            <button
              onClick={() => refreshFeeds()}
              disabled={isRefreshing}
              className="flex items-center gap-2 px-3 sm:px-4 h-9 text-sm rounded-full border border-[var(--color-border)] hover:bg-[var(--color-card)] active:bg-[var(--color-border)] transition disabled:opacity-50"
              title="Refresh feed (R)"
              aria-label="Refresh feeds"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">{isRefreshing ? "Refreshing..." : "Refresh"}</span>
            </button>

            {/* Last updated + footer link — desktop only */}
            <div className="hidden md:flex items-center gap-2">
              {lastUpdated && (
                <button
                  onClick={() => refreshFeeds({ silent: true })}
                  className="text-xs text-[var(--color-muted)] hover:text-[var(--color-text)] transition underline-offset-2 hover:underline"
                  title="Click to check for newer articles"
                >
                  {new Intl.DateTimeFormat(undefined, {
                    hour: "2-digit", minute: "2-digit", timeZoneName: "short",
                  }).format(new Date(lastUpdated))}
                </button>
              )}
              <button
                onClick={() => document.getElementById("site-footer")?.scrollIntoView({ behavior: "smooth" })}
                className="flex items-center gap-1 text-xs text-[var(--color-muted)] hover:text-[var(--color-text)] transition px-2 h-7 rounded-full hover:bg-[var(--color-card)] border border-transparent hover:border-[var(--color-border)]"
                title="Jump to page links"
              >
                <ChevronDown className="w-3 h-3" />
                Links
              </button>
            </div>
          </div>
        </div>

        {/* Feed Toggle — hidden on mobile (tabs live in the bottom nav) */}
        <div className="hidden sm:block max-w-5xl mx-auto px-6 border-t border-[var(--color-border)]">
          <div className="flex items-center gap-1 py-2 text-sm font-medium">
            <button
              onClick={() => setActiveFeed("all")}
              className={`px-5 py-1.5 rounded-full transition-all ${activeFeed === "all" 
                ? "bg-[var(--color-text)] text-[var(--color-card)] shadow-sm" 
                : "text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-card)]"}`}
              title="Home (press 1)"
            >
              Home
            </button>
            <button
              onClick={() => setActiveFeed("breaking")}
              className={`px-5 py-1.5 rounded-full transition-all flex items-center gap-2 ${activeFeed === "breaking"
                ? "bg-[var(--color-text)] text-[var(--color-card)] shadow-sm"
                : "text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-card)]"}`}
              title="Breaking (press 2)"
            >
              <span className={`w-1.5 h-1.5 rounded-full ${hasBreakingNews ? "bg-red-500 animate-pulse" : "bg-[var(--color-border)]"}`} />
              Breaking
              {breaking.length > 0 && (
                <span className={`px-1.5 rounded text-[10px] ${activeFeed === "breaking" ? "bg-white/20" : "bg-[var(--color-border)]"}`}>
                  {breaking.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveFeed("mine")}
              className={`px-5 py-1.5 rounded-full transition-all flex items-center gap-2 ${activeFeed === "mine"
                ? "bg-[var(--color-text)] text-[var(--color-card)] shadow-sm"
                : "text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-card)]"}`}
              title="For You (press 3)"
            >
              For You
              {mySources.length > 0 && (
                <span className={`px-1.5 rounded text-[10px] ${activeFeed === "mine" ? "bg-white/20" : "bg-[var(--color-border)]"}`}>
                  {mySources.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveFeed("trending")}
              className={`px-5 py-1.5 rounded-full transition-all flex items-center gap-2 ${activeFeed === "trending"
                ? "bg-[var(--color-text)] text-[var(--color-card)] shadow-sm"
                : "text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-card)]"}`}
              title="Trending (press 4)"
            >
              <TrendingUp className="w-3.5 h-3.5" />
              Trending
            </button>
          </div>
        </div>
      </header>

      {/* Breaking News Ticker — hidden after user dismisses; re-shows on new headlines */}
      {hasRecentBreaking && !tickerDismissed && (
        <div className="bg-red-600 text-white sticky top-16 z-40 overflow-hidden select-none">
          <div className="flex items-stretch">
            {/* Pinned BREAKING label */}
            <div className="flex items-center gap-2 px-4 py-2 font-bold text-sm tracking-wide shrink-0 bg-red-700 border-r border-red-500">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 animate-pulse" />
              <span>BREAKING</span>
            </div>

            {/* Scrollable ticker — tap to pause/resume on mobile, hover pauses on desktop.
                Guard: if the user clicked an article link, don't toggle the pause state —
                that was the cause of the "ticker freezes on link click" bug. */}
            <div
              className={`flex-1 overflow-hidden ticker-area py-2 ${tickerPaused ? "paused" : ""} md:cursor-default cursor-pointer relative`}
              onClick={e => {
                if ((e.target as HTMLElement).closest("a")) return; // link click — don't pause
                setTickerPaused(p => !p);
              }}
              aria-label={tickerPaused ? "Resume breaking news ticker" : "Pause breaking news ticker"}
              title={tickerPaused ? "Tap to resume scrolling" : "Tap to pause scrolling"}
            >
              {tickerPaused && (
                <div className="absolute left-3 top-1/2 -translate-y-1/2 z-10 text-[10px] px-2 py-0.5 rounded-full bg-black/40 text-white backdrop-blur pointer-events-none">
                  Paused — tap to resume
                </div>
              )}
              <div className="ticker-track">
                {[...breakingNews, ...breakingNews].map((article, i) => (
                  <React.Fragment key={`${article.link}-${i}`}>
                    <a
                      href={article.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={e => e.stopPropagation()}
                      className="text-sm font-medium hover:underline underline-offset-2 decoration-white/60 shrink-0 cursor-pointer"
                    >
                      {article.title}
                    </a>
                    <span className="mx-6 opacity-40 shrink-0 text-[10px]">◆</span>
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Dismiss button — hides ticker until new headlines arrive or page reloads */}
            <button
              onClick={e => { e.stopPropagation(); dismissTicker(); }}
              className="flex items-center px-3 shrink-0 text-white/60 hover:text-white bg-red-600 hover:bg-red-700 border-l border-red-500/60 transition"
              aria-label="Dismiss breaking news ticker"
              title="Hide until new headlines"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Hero + value props — mobile only (desktop has a full news layout, no title needed) */}
      <div className="lg:hidden">
        <div className="max-w-3xl mx-auto px-6 pt-6 pb-4 text-center">
          <h1 className="text-3xl font-semibold tracking-tight">{APP_NAME}</h1>
          <p className="mt-2 text-base text-[var(--color-muted)]">Thoughtfully curated news from the best sources. Fresh. Clear. No noise.</p>
        </div>
        <div className="max-w-3xl mx-auto px-6 pb-4">
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-[var(--color-muted)]">
            {["Curated sources only","No algorithm","No ads","No account required","Saved locally"].map(item => (
              <span key={item} className="flex items-center gap-1.5">
                <span className="text-[var(--color-accent)] font-bold">✓</span>{item}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Search bar — visible on both mobile and desktop */}
      <div className="max-w-3xl lg:max-w-[1400px] mx-auto px-6 pt-3 lg:pt-8 pb-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-muted)] pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search articles, topics, sources…"
            autoComplete="off"
            className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] text-[16px] sm:text-sm placeholder:text-[var(--color-muted)] focus:outline-none focus:border-[var(--color-accent)]/60 transition"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--color-muted)] hover:text-[var(--color-text)] transition"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        {searchQuery.trim() && (
          <p className="text-[11px] text-[var(--color-muted)] mt-2 pl-1 tabular-nums">
            {displayArticles.length} result{displayArticles.length !== 1 ? "s" : ""} for &quot;{searchQuery.trim()}&quot;
          </p>
        )}
      </div>

      {/* ═══════════════════════════════════════════════════════════════════
           MOBILE LAYOUT  (< lg)   — single column, unchanged behaviour
           ═══════════════════════════════════════════════════════════════════ */}
      <div className="lg:hidden">

        {/* Category chips */}
        {!searchQuery.trim() && availableCategories.length > 0 && !loading && (
          <div className="max-w-3xl mx-auto px-6 pb-3">
            <div className="overflow-x-auto scrollbar-hide -mx-1 px-1">
              <div className="flex gap-2 min-w-max py-0.5">
                <button onClick={() => setActiveCategory(null)} className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${ activeCategory === null ? "bg-[var(--color-text)] text-[var(--color-card)]" : "bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-text)]" }`}>All</button>
                {availableCategories.map(cat => (
                  <button key={cat} onClick={() => setActiveCategory(activeCategory === cat ? null : cat)} className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${ activeCategory === cat ? "bg-[var(--color-text)] text-[var(--color-card)]" : "bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-text)]" }`}>{cat}</button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Widget strip */}
        {!searchQuery.trim() && <WidgetStrip />}

        {/* World clocks — mobile scrollable chip row */}
        {!searchQuery.trim() && (
          <div className="max-w-3xl mx-auto px-6 pb-4">
            <WorldClocks compact />
          </div>
        )}

        {/* Refresh status */}
        {isRefreshing && (
          <div className="max-w-3xl mx-auto px-6 pb-4 flex justify-center">
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[var(--color-card)] border border-[var(--color-border)] text-sm text-[var(--color-muted)] shadow-sm">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-[var(--color-accent)]" />
              <span>Fetching latest news…</span>
              <span className="text-[var(--color-accent)] font-medium tabular-nums">{refreshElapsed}s</span>
            </div>
          </div>
        )}

        {/* ── Trending feed (mobile) ── */}
        {activeFeed === "trending" && (
          <main className="max-w-3xl mx-auto px-6 pb-safe-mobile">
            <p className="text-[11px] text-[var(--color-muted)] text-center mb-4">
              Most liked stories · past 7 days · updated every minute
            </p>
            {trendingLoading ? (
              <div className="space-y-5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-32 bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : trendingArticles.length === 0 ? (
              <div className="text-center py-20 space-y-3">
                <TrendingUp className="w-9 h-9 mx-auto text-[var(--color-muted)]" />
                <p className="text-xl font-semibold">No trending stories yet</p>
                <p className="text-sm text-[var(--color-muted)] max-w-xs mx-auto leading-relaxed">
                  Stories climb here when readers like them. Hit the 👍 on any article to cast the first vote.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {trendingArticles.map((story, rank) => (
                  <article key={story.slug} className="group bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl overflow-hidden hover:border-[var(--color-accent)]/30 transition-all hover:shadow-sm">
                    <a href={story.url} target="_blank" rel="noopener noreferrer" className="block">
                      {story.imageUrl && (
                        <div className="relative h-44 overflow-hidden bg-gray-100 dark:bg-gray-800">
                          <img src={story.imageUrl} alt={story.title} loading="lazy" decoding="async" className="w-full h-full object-cover group-hover:scale-[1.015] transition-transform duration-700" />
                          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/50 via-black/20 to-transparent" />
                          <span className="absolute top-3 left-3 bg-black/60 text-white text-[11px] font-bold px-2 py-0.5 rounded-full backdrop-blur-sm">
                            #{rank + 1}
                          </span>
                        </div>
                      )}
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-semibold text-sm text-[var(--color-text)] truncate">{story.source}</span>
                            {story.category && <span className="px-2 py-0.5 rounded-full bg-[var(--color-border)] text-[10px] font-medium shrink-0 text-[var(--color-muted)]">{story.category}</span>}
                            {story.isPaywall && <Lock className="w-3 h-3 text-amber-500 shrink-0" aria-label="Subscriber content" />}
                          </div>
                          <span className="text-xs text-[var(--color-muted)] tabular-nums shrink-0 mt-px">
                            {story.pubDate ? timeAgo(story.pubDate) : ""}
                          </span>
                        </div>
                        <h2 className="text-[20px] leading-snug font-semibold tracking-[-0.3px] group-hover:text-[var(--color-accent)] transition-colors line-clamp-3">{story.title}</h2>
                        <p className="mt-3 text-[14px] leading-[1.6] text-[var(--color-muted)] line-clamp-2">{story.excerpt}</p>
                      </div>
                    </a>
                    <div className="px-4 pb-4 flex items-center gap-3">
                      <button
                        onClick={e => { e.preventDefault(); likeArticle(story.url); }}
                        className={`inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full border transition ${likedArticles.has(story.url) ? "border-[var(--color-accent)] text-[var(--color-accent)] bg-[var(--color-accent)]/5" : "border-[var(--color-border)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"}`}
                      >
                        👍 {likeCounts.has(story.url) ? likeCounts.get(story.url) : story.likeCount}
                      </button>
                      <a href={`/story/${story.slug}`} className="text-xs text-[var(--color-muted)] hover:text-[var(--color-text)] transition underline-offset-2 hover:underline" onClick={e => e.stopPropagation()}>
                        Story page ↗
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </main>
        )}

        {/* Mobile article feed */}
        {activeFeed !== "trending" && <main className="max-w-3xl mx-auto px-6 pb-safe-mobile">
          {loading ? (
            <div className="space-y-8">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-40 bg-[var(--color-card)] border border-[var(--color-border)] rounded-3xl animate-pulse" />)}</div>
          ) : displayArticles.length === 0 ? (
            <div className="text-center py-24 space-y-4">
              {isRefreshing ? (
                <><div className="flex justify-center"><RefreshCw className="w-8 h-8 animate-spin text-[var(--color-accent)]" /></div><p className="text-2xl font-semibold">Fetching articles…</p><p className="text-sm tabular-nums text-[var(--color-accent)]">{refreshElapsed}s elapsed</p></>
              ) : searchQuery.trim() ? (
                <><Search className="w-7 h-7 mx-auto text-[var(--color-muted)]" /><p className="text-xl font-semibold">No results for &quot;{searchQuery.trim()}&quot;</p><button onClick={() => setSearchQuery("")} className="mt-2 inline-flex items-center gap-2 px-5 py-2 rounded-full border border-[var(--color-border)] text-sm hover:bg-[var(--color-card)] transition"><X className="w-3.5 h-3.5" />Clear search</button></>
              ) : activeFeed === "mine" && mySources.length === 0 ? (
                <><Heart className="w-8 h-8 mx-auto text-[var(--color-muted)]" /><p className="text-xl font-semibold">Your feed is empty</p><p className="text-sm text-[var(--color-muted)] max-w-xs mx-auto leading-relaxed">Tap <strong>♥ Follow source</strong> on any article. No algorithm — just the sources you choose.</p><button onClick={() => setActiveFeed("all")} className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--color-text)] text-[var(--color-card)] text-sm font-medium">Browse news</button></>
              ) : (
                <><p className="text-2xl font-semibold">No articles yet</p><button onClick={() => refreshFeeds()} className="mt-4 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[var(--color-text)] text-[var(--color-card)] text-sm font-medium"><RefreshCw className="w-4 h-4" />Refresh now</button></>
              )}
            </div>
          ) : (
            <>
              {activeFeed === "mine" && mySources.length > 0 && !searchQuery && <p className="text-[11px] text-[var(--color-muted)] text-center mb-4">Sources you follow · no algorithm · saved on this device</p>}
              <div className="space-y-5">
                {displayArticles.slice(0, visibleCount).map((article) => (
                  <article key={article.link} className="group bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl overflow-hidden hover:border-[var(--color-accent)]/30 transition-all hover:shadow-sm">
                    <a href={article.link} target="_blank" rel="noopener noreferrer" className="block">
                      {article.image && (
                        <div className="relative h-44 overflow-hidden bg-gray-100 dark:bg-gray-800">
                          <img src={article.image} alt={article.title} loading="lazy" decoding="async" className="w-full h-full object-cover group-hover:scale-[1.015] transition-transform duration-700" />
                          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/50 via-black/20 to-transparent" />
                          {article.isPaywall && (
                            <span className="absolute top-2 right-2 flex items-center gap-1 bg-amber-500/95 text-white text-[9px] font-semibold px-1.5 py-0.5 rounded-full backdrop-blur-sm shadow-sm">
                              <Lock className="w-2.5 h-2.5" /> Sub
                            </span>
                          )}
                        </div>
                      )}
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-semibold text-sm text-[var(--color-text)] truncate">{article.sourceName}</span>
                            {article.category && <span className="px-2 py-0.5 rounded-full bg-[var(--color-border)] text-[10px] font-medium shrink-0 text-[var(--color-muted)]">{article.category}</span>}
                            {article.isPaywall && (
                              <span className="inline-flex items-center gap-1 bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[9px] font-semibold px-1.5 py-0.5 rounded-full shrink-0 border border-amber-500/25" title="May require subscription">
                                <Lock className="w-2.5 h-2.5" /> Sub
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-[var(--color-muted)] tabular-nums shrink-0 mt-px">{timeAgo(article.pubDate)}</span>
                        </div>
                        <h2 className="text-[20px] leading-snug font-semibold tracking-[-0.3px] group-hover:text-[var(--color-accent)] transition-colors line-clamp-3">{article.title}</h2>
                        <p className="mt-3 text-[14px] leading-[1.6] text-[var(--color-muted)] line-clamp-2">{article.contentSnippet}</p>
                      </div>
                    </a>
                    <div className="px-4 pb-4 flex items-center gap-2 flex-wrap">
                      <button onClick={e => { e.preventDefault(); const exists = mySources.some(s => s.name === article.sourceName); saveMySources(exists ? mySources.filter(s => s.name !== article.sourceName) : [...mySources, { id: article.sourceName, name: article.sourceName }]); }} className={`inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full border transition ${ isFollowing(article.sourceName) ? "border-[var(--color-accent)] text-[var(--color-accent)] bg-[var(--color-accent)]/5" : "border-[var(--color-border)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]" }`}>
                        <Heart className={`w-3 h-3 ${isFollowing(article.sourceName) ? "fill-current" : ""}`} />
                        {isFollowing(article.sourceName) ? "Following" : "Follow source"}
                      </button>
                      <button
                        onClick={e => { e.preventDefault(); likeArticle(article.link); }}
                        className={`inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full border transition ${likedArticles.has(article.link) ? "border-[var(--color-accent)] text-[var(--color-accent)] bg-[var(--color-accent)]/5" : "border-[var(--color-border)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"}`}
                        title={likedArticles.has(article.link) ? "Unlike" : "Like this story"}
                      >
                        👍{likeCounts.has(article.link) ? ` ${likeCounts.get(article.link)}` : ""}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              <div className="mt-10 flex flex-col items-center gap-3 text-center pb-8">
                <div className="text-[11px] text-[var(--color-muted)] tabular-nums">{Math.min(visibleCount, displayArticles.length)} / {displayArticles.length} stories</div>
                {visibleCount < displayArticles.length ? (
                  <><button onClick={() => setVisibleCount(c => Math.min(c + 24, displayArticles.length))} className="px-6 py-2 text-sm rounded-full border border-[var(--color-border)] hover:bg-[var(--color-card)] transition">Load more</button><div ref={loadMoreRef} className="h-6 w-full" aria-hidden="true" /></>
                ) : (
                  <div className="flex flex-col items-center gap-3"><div className="text-xs text-[var(--color-muted)]">End of this batch.</div><button onClick={() => refreshFeeds()} disabled={isRefreshing} className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[var(--color-text)] text-[var(--color-card)] text-sm font-medium disabled:opacity-50"><RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />{isRefreshing ? "Refreshing…" : "Refresh for new stories"}</button></div>
                )}
              </div>
            </>
          )}
        </main>}
      </div>

      {/* ═══════════════════════════════════════════════════════════════════
           DESKTOP LAYOUT  (lg+)   — magazine grid + sticky sidebar
           ═══════════════════════════════════════════════════════════════════ */}
      <div className="hidden lg:block w-full max-w-[1440px] mx-auto px-6 xl:px-10 pb-16">
        <div className="grid grid-cols-[1fr_288px] xl:grid-cols-[1fr_312px] gap-8 items-start">

          {/* ── Main content column ── */}
          <main className="min-w-0">

            {/* Refresh status */}
            {isRefreshing && (
              <div className="mb-4 flex justify-center">
                <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[var(--color-card)] border border-[var(--color-border)] text-sm text-[var(--color-muted)] shadow-sm">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[var(--color-accent)]" />
                  <span>Fetching latest news…</span>
                  <span className="text-[var(--color-accent)] font-medium tabular-nums">{refreshElapsed}s</span>
                </div>
              </div>
            )}

            {/* For You note */}
            {activeFeed === "mine" && mySources.length > 0 && !searchQuery && (
              <p className="text-[11px] text-[var(--color-muted)] mb-4">
                Sources you follow · no algorithm · saved on this device
              </p>
            )}

            {/* ── Category chips — desktop main column, scrollable horizontal strip ── */}
            {availableCategories.length > 0 && !searchQuery.trim() && activeFeed !== "trending" && !loading && (
              <div className="mb-6 overflow-x-auto scrollbar-hide -mx-1 px-1">
                <div className="flex gap-2 min-w-max pb-0.5">
                  <button
                    onClick={() => setActiveCategory(null)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                      activeCategory === null
                        ? "bg-[var(--color-text)] text-[var(--color-card)]"
                        : "bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-text)]"
                    }`}
                  >
                    All
                  </button>
                  {availableCategories.map(cat => (
                    <button
                      key={cat}
                      onClick={() => setActiveCategory(activeCategory === cat ? null : cat)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                        activeCategory === cat
                          ? "bg-[var(--color-text)] text-[var(--color-card)]"
                          : "bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-text)]"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ── Trending tab (desktop) ── */}
            {activeFeed === "trending" && (
              <div>
                <p className="text-[11px] text-[var(--color-muted)] mb-5">
                  Most liked stories · past 7 days · updated every minute
                </p>
                {trendingLoading ? (
                  <div className="grid grid-cols-2 gap-6">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="h-48 bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl animate-pulse" />
                    ))}
                  </div>
                ) : trendingArticles.length === 0 ? (
                  <div className="text-center py-20 space-y-3">
                    <TrendingUp className="w-10 h-10 mx-auto text-[var(--color-muted)]" />
                    <p className="text-2xl font-semibold">No trending stories yet</p>
                    <p className="text-sm text-[var(--color-muted)] max-w-sm mx-auto leading-relaxed">
                      Stories climb here when readers like them. Hit 👍 on any article to get the board started.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-6">
                    {trendingArticles.map((story, rank) => (
                      <article key={story.slug} className="group bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl overflow-hidden hover:border-[var(--color-accent)]/30 transition-all duration-200 hover:shadow-sm flex flex-col">
                        <a href={story.url} target="_blank" rel="noopener noreferrer" className="flex-1">
                          {story.imageUrl && (
                            <div className="relative h-44 overflow-hidden bg-gray-100 dark:bg-gray-800">
                              <img src={story.imageUrl} alt={story.title} loading="lazy" decoding="async" className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out" />
                              <span className="absolute top-2 left-2 bg-black/60 text-white text-[10px] font-bold px-2 py-0.5 rounded-full backdrop-blur-sm">#{rank + 1}</span>
                            </div>
                          )}
                          <div className="p-4">
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="font-semibold text-sm text-[var(--color-text)] truncate">{story.source}</span>
                                {story.isPaywall && <span title="May require subscription"><Lock className="w-3 h-3 text-amber-500 shrink-0" aria-label="Subscriber content" /></span>}
                              </div>
                              <span className="text-xs text-[var(--color-muted)] shrink-0 tabular-nums">{story.pubDate ? timeAgo(story.pubDate) : ""}</span>
                            </div>
                            {story.category && <span className="inline-block px-2 py-0.5 rounded-full bg-[var(--color-border)] text-[10px] font-medium text-[var(--color-muted)] mb-2">{story.category}</span>}
                            <h3 className="text-[14px] xl:text-[15px] font-semibold leading-snug line-clamp-2 group-hover:text-[var(--color-accent)] transition-colors">{story.title}</h3>
                            {story.excerpt && <p className="text-xs text-[var(--color-muted)] mt-2 line-clamp-2 leading-relaxed">{story.excerpt}</p>}
                          </div>
                        </a>
                        <div className="px-4 pb-4 mt-auto flex items-center gap-2">
                          <button
                            onClick={e => { e.preventDefault(); likeArticle(story.url); }}
                            className={`inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full border transition ${likedArticles.has(story.url) ? "border-[var(--color-accent)] text-[var(--color-accent)] bg-[var(--color-accent)]/5" : "border-[var(--color-border)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"}`}
                          >
                            👍 {likeCounts.has(story.url) ? likeCounts.get(story.url) : story.likeCount}
                          </button>
                          <a href={`/story/${story.slug}`} className="text-xs text-[var(--color-muted)] hover:text-[var(--color-text)] transition hover:underline underline-offset-2" onClick={e => e.stopPropagation()}>
                            Story page ↗
                          </a>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── Article grid (hidden when trending tab is active) ── */}
            {activeFeed !== "trending" && (loading ? (
              <div className="space-y-6">
                <div className="h-[420px] bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl animate-pulse" />
                <div className="grid grid-cols-3 gap-5">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-48 bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl animate-pulse" />)}</div>
              </div>
            ) : displayArticles.length === 0 ? (
              <div className="text-center py-24 space-y-4">
                {isRefreshing ? (
                  <><RefreshCw className="w-8 h-8 animate-spin text-[var(--color-accent)] mx-auto" /><p className="text-2xl font-semibold">Fetching articles…</p></>
                ) : searchQuery.trim() ? (
                  <><Search className="w-7 h-7 mx-auto text-[var(--color-muted)]" /><p className="text-xl font-semibold">No results for &quot;{searchQuery.trim()}&quot;</p><button onClick={() => setSearchQuery("")} className="mt-2 inline-flex items-center gap-2 px-5 py-2 rounded-full border border-[var(--color-border)] text-sm hover:bg-[var(--color-card)] transition"><X className="w-3.5 h-3.5" />Clear search</button></>
                ) : activeFeed === "mine" && mySources.length === 0 ? (
                  <><Heart className="w-8 h-8 mx-auto text-[var(--color-muted)]" /><p className="text-xl font-semibold">Your feed is empty</p><p className="text-sm text-[var(--color-muted)] max-w-xs mx-auto">Follow sources using ♥ on any article.</p><button onClick={() => setActiveFeed("all")} className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--color-text)] text-[var(--color-card)] text-sm font-medium">Browse news</button></>
                ) : (
                  <><p className="text-2xl font-semibold">No articles yet</p><button onClick={() => refreshFeeds()} className="mt-4 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[var(--color-text)] text-[var(--color-card)] text-sm font-medium"><RefreshCw className="w-4 h-4" />Refresh now</button></>
                )}
              </div>
            ) : (
              (() => {
                // Carousel takes the first 10 image articles; grid gets everything else
                const withImg = displayArticles.filter(a => !!a.image);
                const carouselArticles = withImg.slice(0, 10) as (typeof withImg[0] & { image: string })[];
                const carouselLinks = new Set(carouselArticles.map(a => a.link));
                const desktopGrid = displayArticles.filter(a => !carouselLinks.has(a.link));
                const visibleGrid = desktopGrid.slice(0, desktopVisibleCount);
                const toggleFollow = (name: string) => saveMySources(
                  mySources.some(s => s.name === name)
                    ? mySources.filter(s => s.name !== name)
                    : [...mySources, { id: name, name }]
                );
                return (
                  <>
                    {/* ── Hero carousel: top 10 image articles, auto-sliding ── */}
                    {carouselArticles.length > 0 && (
                      <div className="mb-10">
                        <HeroCarousel
                          articles={carouselArticles}
                          isFollowing={isFollowing}
                          onToggle={toggleFollow}
                        />
                      </div>
                    )}

                    {/* ── Divider ── */}
                    {desktopGrid.length > 0 && (
                      <div className="flex items-center gap-4 mb-8">
                        <div className="h-px flex-1 bg-[var(--color-border)]" />
                        <span className="text-[10px] font-bold tracking-widest uppercase text-[var(--color-muted)] shrink-0">More Stories</span>
                        <div className="h-px flex-1 bg-[var(--color-border)]" />
                      </div>
                    )}

                    {/* ── Grid: remaining articles, two-column, up to desktopVisibleCount ── */}
                    <div className="grid grid-cols-2 gap-6">
                      {visibleGrid.map((article) => (
                        <GridCard key={article.link} article={article} isFollowed={isFollowing(article.sourceName)} onToggle={() => toggleFollow(article.sourceName)} isLiked={likedArticles.has(article.link)} likeCount={likeCounts.get(article.link)} onLike={() => likeArticle(article.link)} />
                      ))}
                    </div>

                    {/* ── Load more (desktop: explicit buttons only, no infinite scroll) ── */}
                    <div className="mt-12 flex flex-col items-center gap-4 text-center pb-12">
                      <div className="text-[11px] text-[var(--color-muted)] tabular-nums">
                        Showing {visibleGrid.length} of {desktopGrid.length} stories · {displayArticles.length} total this refresh
                      </div>
                      {desktopVisibleCount < desktopGrid.length ? (
                        <button
                          onClick={() => setDesktopVisibleCount(c => Math.min(c + 35, desktopGrid.length))}
                          className="px-8 py-2.5 text-sm rounded-full border border-[var(--color-border)] hover:bg-[var(--color-card)] active:bg-[var(--color-border)] transition font-medium"
                        >
                          Load 35 more stories
                        </button>
                      ) : (
                        <button
                          onClick={() => refreshFeeds()}
                          disabled={isRefreshing}
                          className="inline-flex items-center gap-2 px-8 py-2.5 rounded-full bg-[var(--color-text)] text-[var(--color-card)] text-sm font-medium disabled:opacity-50 transition"
                        >
                          <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
                          {isRefreshing ? "Refreshing…" : "Refresh for new stories"}
                        </button>
                      )}
                    </div>
                  </>
                );
              })()
            ))}
          </main>

          {/* ── Sticky sidebar ── */}
          <DesktopSidebar
            mySources={mySources}
            activeFeed={activeFeed}
            onOpenFollowing={() => setShowManageSources(true)}
            onOpenSubmit={() => setShowSubmitModal(true)}
            latestArticles={latestArticles}
            activeCategory={activeCategory}
            setActiveCategory={setActiveCategory}
            availableCategories={availableCategories}
          />

        </div>
      </div>

      <PublicSubmitModal
        isOpen={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
      />

      {/* ── Scroll-to-top FAB — both mobile (above bottom nav) and desktop ── */}
      {showScrollTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-50 w-11 h-11 rounded-full bg-[var(--color-card)] border border-[var(--color-border)] shadow-md flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-text)] hover:border-[var(--color-accent)]/50 transition-all active:scale-95"
          aria-label="Back to top"
          title="Back to top"
        >
          <ChevronUp className="w-4 h-4" />
        </button>
      )}

      {/* ── Mobile bottom navigation (hidden on sm+) ── */}
      <nav
        className="sm:hidden fixed bottom-0 left-0 right-0 z-50 bg-[var(--color-card)]/95 backdrop-blur-xl border-t border-[var(--color-border)]"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
        aria-label="Mobile navigation"
      >
        <div className="flex items-stretch justify-around">
          <button
            onClick={() => { setActiveFeed("all"); setSearchQuery(""); window.scrollTo({ top: 0, behavior: "smooth" }); }}
            className={`flex flex-col items-center gap-1 flex-1 py-2.5 px-2 transition-colors ${
              activeFeed === "all" && !searchQuery
                ? "text-[var(--color-accent)]"
                : "text-[var(--color-muted)]"
            }`}
            aria-label="Home feed"
          >
            <Home className="w-5 h-5" />
            <span className="text-[10px] font-medium">Home</span>
          </button>

          <button
            onClick={() => { setActiveFeed("breaking"); setSearchQuery(""); }}
            className={`flex flex-col items-center gap-1 flex-1 py-2.5 px-2 relative transition-colors ${
              activeFeed === "breaking" && !searchQuery
                ? "text-[var(--color-accent)]"
                : "text-[var(--color-muted)]"
            }`}
            aria-label="Breaking news"
          >
            <div className="relative">
              <AlertTriangle className="w-5 h-5" />
              {breaking.length > 0 && (
                <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-red-500" />
              )}
            </div>
            <span className="text-[10px] font-medium">Breaking</span>
          </button>

          <button
            onClick={() => { setActiveFeed("mine"); setSearchQuery(""); }}
            className={`flex flex-col items-center gap-1 flex-1 py-2.5 px-2 transition-colors ${
              activeFeed === "mine" && !searchQuery
                ? "text-[var(--color-accent)]"
                : "text-[var(--color-muted)]"
            }`}
            aria-label="For You feed"
          >
            <Heart className={`w-5 h-5 ${activeFeed === "mine" && !searchQuery ? "fill-current" : ""}`} />
            <span className="text-[10px] font-medium">For You</span>
          </button>

          <button
            onClick={() => { setActiveFeed("trending"); setSearchQuery(""); }}
            className={`flex flex-col items-center gap-1 flex-1 py-2.5 px-2 transition-colors ${
              activeFeed === "trending" && !searchQuery
                ? "text-[var(--color-accent)]"
                : "text-[var(--color-muted)]"
            }`}
            aria-label="Trending stories"
          >
            <TrendingUp className="w-5 h-5" />
            <span className="text-[10px] font-medium">Trending</span>
          </button>
        </div>
      </nav>

      {/* ── Following Sources Modal ── */}
      {showManageSources && (
        <div className="fixed inset-0 bg-black/50 z-[300] flex items-center justify-center p-4" onClick={() => setShowManageSources(false)}>
          <div 
            className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-3xl w-full max-w-2xl max-h-[85vh] overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="p-6 border-b border-[var(--color-border)] flex justify-between items-center">
              <div>
                <div className="font-semibold text-lg">Following</div>
                <div className="text-sm text-[var(--color-muted)]">Manage sources that appear in your For You feed</div>
              </div>
              <button onClick={() => setShowManageSources(false)} className="text-2xl leading-none text-[var(--color-muted)] hover:text-[var(--color-text)]">×</button>
            </div>

            <div className="p-6 overflow-auto max-h-[60vh] grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ALL_SOURCES.map(source => {
                const followed = mySources.some(s => s.name === source.name);
                return (
                  <button
                    key={source.id}
                    onClick={() => {
                      const exists = mySources.some(s => s.name === source.name);
                      const updated = exists
                        ? mySources.filter(s => s.name !== source.name)
                        : [...mySources, { id: source.id, name: source.name }];
                      saveMySources(updated);
                    }}
                    className={`text-left p-3 rounded-2xl border transition flex justify-between items-center ${
                      followed 
                        ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/5' 
                        : 'border-[var(--color-border)] hover:border-[var(--color-accent)]/40'
                    }`}
                  >
                    <div>
                      <div className="font-medium text-sm">{source.name}</div>
                      <div className="text-[10px] text-[var(--color-muted)]">{source.category}</div>
                    </div>
                    {followed && <div className="text-[var(--color-accent)] text-sm">Following</div>}
                  </button>
                );
              })}
            </div>

            <div className="p-6 border-t border-[var(--color-border)] flex justify-end gap-3">
              <button 
                onClick={() => saveMySources([])} 
                className="px-4 py-2 text-sm text-[var(--color-muted)] hover:text-red-500"
              >
                Clear all
              </button>
              <button 
                onClick={() => setShowManageSources(false)} 
                className="px-5 py-2 text-sm rounded-full bg-[var(--color-text)] text-[var(--color-card)]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
