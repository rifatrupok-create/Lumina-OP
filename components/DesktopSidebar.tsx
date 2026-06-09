"use client";

import React from "react";
import { Plus, Heart } from "lucide-react";
import { WidgetStrip } from "@/components/WidgetStrip";
import { WorldClocks } from "@/components/WorldClocks";

interface Article {
  sourceName: string;
  title: string;
  link: string;
  pubDate: string;
  image?: string | null;
}

interface DesktopSidebarProps {
  mySources:            { id: string; name: string }[];
  onOpenFollowing:      () => void;
  onOpenSubmit:         () => void;
  activeFeed:           "all" | "breaking" | "mine" | "trending";
  latestArticles:       Article[];
  activeCategory:       string | null;
  setActiveCategory:    (cat: string | null) => void;
  availableCategories:  string[];
}

function timeAgoLocal(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60_000);
  const h = Math.floor(diff / 3_600_000);
  if (m < 2)   return "just now";
  if (m < 60)  return `${m}m ago`;
  if (h < 24)  return `${h}h ago`;
  return new Date(dateStr).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function DesktopSidebar({
  mySources,
  onOpenFollowing,
  onOpenSubmit,
  activeFeed,
  latestArticles,
  activeCategory,
  setActiveCategory,
  availableCategories,
}: DesktopSidebarProps) {
  return (
    /*
     * max-h + overflow-y-auto: the sidebar scrolls independently within the viewport.
     * Without this, the tall WorldClocks (34 timezones) + WidgetStrip push "Latest"
     * and lower widgets below the visible area with no way to reach them.
     * scrollbar-hide keeps it tidy; pr-0.5 avoids clipping the border on the inner cards.
     */
    <aside className="sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto scrollbar-hide space-y-5 min-w-0 pr-0.5">

      {/* Latest headlines — FIRST so it's always visible above the fold */}
      {latestArticles.length > 0 && (
        <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--color-border)]">
            <p className="text-[10px] font-bold tracking-widest uppercase text-[var(--color-muted)]">
              Latest
            </p>
          </div>
          <div className="divide-y divide-[var(--color-border)]">
            {latestArticles.map((article) => (
              <a
                key={article.link}
                href={article.link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex gap-3 p-3 hover:bg-[var(--color-border)]/40 transition-colors group"
              >
                {article.image && (
                  <img
                    src={article.image}
                    alt={article.title}
                    loading="lazy"
                    decoding="async"
                    className="w-12 h-12 rounded-lg object-cover shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] text-[var(--color-muted)] mb-0.5">
                    <span className="font-semibold">{article.sourceName}</span>
                    {" · "}
                    <span className="tabular-nums">{timeAgoLocal(article.pubDate)}</span>
                  </p>
                  <p className="text-xs text-[var(--color-text)] line-clamp-2 group-hover:text-[var(--color-accent)] transition-colors leading-snug">
                    {article.title}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* World clocks — below Latest so it doesn't push headlines off-screen */}
      <WorldClocks />

      {/* Live widgets — weather + markets, always expanded in sidebar */}
      <WidgetStrip sidebar />

      {/* Browse by category */}
      {availableCategories.length > 0 && (
        <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--color-border)]">
            <p className="text-[10px] font-bold tracking-widest uppercase text-[var(--color-muted)]">Browse</p>
          </div>
          <div className="p-2">
            <button
              onClick={() => setActiveCategory(null)}
              className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-colors ${
                activeCategory === null
                  ? "bg-[var(--color-text)] text-[var(--color-card)] font-semibold"
                  : "text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-border)]"
              }`}
            >
              All categories
            </button>
            {availableCategories.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(activeCategory === cat ? null : cat)}
                className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-colors flex items-center justify-between ${
                  activeCategory === cat
                    ? "bg-[var(--color-text)] text-[var(--color-card)] font-semibold"
                    : "text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-border)]"
                }`}
              >
                <span>{cat}</span>
                {activeCategory === cat && <span className="text-xs opacity-60">✓</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Following */}
      <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--color-border)]">
          <p className="text-[10px] font-bold tracking-widest uppercase text-[var(--color-muted)]">
            Your Sources
          </p>
        </div>
        <div className="p-4">
          {mySources.length === 0 ? (
            <p className="text-xs text-[var(--color-muted)] leading-relaxed">
              Follow sources using ♥ on any article. Your picks are saved locally — no account, no algorithm.
            </p>
          ) : (
            <div className="space-y-2 mb-3">
              {mySources.slice(0, 6).map(s => (
                <div key={s.id} className="flex items-center gap-2">
                  <Heart className="w-3 h-3 text-[var(--color-accent)] fill-current shrink-0" />
                  <span className="text-sm text-[var(--color-text)] truncate">{s.name}</span>
                </div>
              ))}
              {mySources.length > 6 && (
                <p className="text-xs text-[var(--color-muted)] pl-5">+{mySources.length - 6} more</p>
              )}
            </div>
          )}
          <button
            onClick={onOpenFollowing}
            className="w-full mt-2 text-sm text-center py-2 rounded-xl border border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-border)] transition-colors"
          >
            {mySources.length === 0 ? "Browse sources" : "Manage following"}
          </button>
        </div>
      </div>

      {/* Submit a source */}
      <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-4 text-center space-y-3">
        <p className="text-sm font-medium text-[var(--color-text)]">Know a great source?</p>
        <p className="text-xs text-[var(--color-muted)]">
          Suggest a publisher for review and possible inclusion.
        </p>
        <button
          onClick={onOpenSubmit}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-[var(--color-border)] text-sm text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-border)] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Submit Source
        </button>
      </div>

      <p className="text-[10px] text-[var(--color-muted)]/40 text-center px-2 leading-relaxed pb-2">
        No ads · No algorithm · No account
      </p>
    </aside>
  );
}
