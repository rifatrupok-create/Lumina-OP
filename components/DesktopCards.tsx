"use client";

/**
 * Desktop-only article card. The lead stories use HeroCarousel; every other
 * article in the desktop two-column grid renders as a GridCard. Only rendered at lg+.
 */

import React from "react";
import { Heart, Lock } from "lucide-react";

interface Article {
  id?: string;
  sourceName: string;
  title: string;
  link: string;
  pubDate: string;
  contentSnippet: string;
  image?: string | null;
  category?: string;
  isPaywall?: boolean;
}

export interface CardProps {
  article: Article;
  isFollowed: boolean;
  onToggle: () => void;
  isLiked?: boolean;
  likeCount?: number;
  onLike?: () => void;
}

function timeAgoLocal(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60_000);
  const h = Math.floor(diff / 3_600_000);
  const d = Math.floor(diff / 86_400_000);
  if (m < 2)   return "just now";
  if (m < 60)  return `${m}m ago`;
  if (h < 24)  return `${h}h ago`;
  if (d === 1) return "yesterday";
  if (d < 7)   return `${d}d ago`;
  return new Date(dateStr).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function FollowBtn({ isFollowed, onToggle }: { isFollowed: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={e => { e.preventDefault(); onToggle(); }}
      className={`inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full border transition-all ${
        isFollowed
          ? "border-[var(--color-accent)] text-[var(--color-accent)] bg-[var(--color-accent)]/5"
          : "border-[var(--color-border)] text-[var(--color-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
      }`}
    >
      <Heart className={`w-3 h-3 ${isFollowed ? "fill-current" : ""}`} />
      {isFollowed ? "Following" : "Follow"}
    </button>
  );
}

// ── Grid card ──────────────────────────────────────────────────────────────────
// Every non-carousel article in the desktop 2-column grid. Image + text.
export function GridCard({ article, isFollowed, onToggle, isLiked, likeCount, onLike }: CardProps) {
  return (
    <article className="group bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl overflow-hidden hover:border-[var(--color-accent)]/30 transition-all duration-200 hover:shadow-sm flex flex-col">
      <a href={article.link} target="_blank" rel="noopener noreferrer" className="flex-1">
        {article.image && (
          <div className="relative h-44 overflow-hidden bg-gray-100 dark:bg-gray-800 shrink-0">
            <img
              src={article.image}
              alt={article.title}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
            />
            <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/20 to-transparent" />
            {article.isPaywall && (
              <span className="absolute top-2 right-2 bg-amber-500/90 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded-full backdrop-blur-sm flex items-center gap-1">
                <Lock className="w-2.5 h-2.5" /> Sub
              </span>
            )}
          </div>
        )}
        <div className={`p-4 ${!article.image ? "pt-4" : ""}`}>
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-semibold text-sm text-[var(--color-text)] truncate">
                {article.sourceName}
              </span>
              {article.isPaywall && !article.image && (
                <span className="inline-flex items-center gap-1 bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[9px] font-semibold px-1.5 py-0.5 rounded-full shrink-0 border border-amber-500/25" title="May require subscription">
                  <Lock className="w-2.5 h-2.5" /> Sub
                </span>
              )}
            </div>
            <span className="text-xs text-[var(--color-muted)] shrink-0 tabular-nums">
              {timeAgoLocal(article.pubDate)}
            </span>
          </div>
          {article.category && (
            <span className="inline-block px-2 py-0.5 rounded-full bg-[var(--color-border)] text-[10px] font-medium text-[var(--color-muted)] mb-2">
              {article.category}
            </span>
          )}
          <h3 className="text-[14px] xl:text-[15px] font-semibold leading-snug line-clamp-2 group-hover:text-[var(--color-accent)] transition-colors">
            {article.title}
          </h3>
          {article.contentSnippet && (
            <p className="text-xs text-[var(--color-muted)] mt-2 line-clamp-2 leading-relaxed">
              {article.contentSnippet}
            </p>
          )}
        </div>
      </a>
      <div className="px-4 pb-4 mt-auto flex items-center gap-2 flex-wrap">
        <FollowBtn isFollowed={isFollowed} onToggle={onToggle} />
        {onLike && (
          <button
            onClick={e => { e.preventDefault(); onLike(); }}
            className={`inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full border transition-all ${
              isLiked
                ? "border-[var(--color-accent)] text-[var(--color-accent)] bg-[var(--color-accent)]/5"
                : "border-[var(--color-border)] text-[var(--color-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
            }`}
            title={isLiked ? "Unlike" : "Like this story"}
          >
            👍{likeCount ? ` ${likeCount}` : ""}
          </button>
        )}
      </div>
    </article>
  );
}
