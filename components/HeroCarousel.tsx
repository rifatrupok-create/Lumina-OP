"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { ChevronLeft, ChevronRight, Heart, Lock } from "lucide-react";

interface Article {
  sourceName: string;
  title:      string;
  link:       string;
  pubDate:    string;
  contentSnippet: string;
  image:      string;  // guaranteed non-null (caller filters)
  category?:  string;
  isPaywall?: boolean;
}

interface HeroCarouselProps {
  articles:    Article[];           // already filtered: image-only, max 10
  isFollowing: (name: string) => boolean;
  onToggle:    (name: string) => void;
}

function timeAgo(dateStr: string): string {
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

const AUTO_ADVANCE_MS = 6000;

export function HeroCarousel({ articles, isFollowing, onToggle }: HeroCarouselProps) {
  const [current, setCurrent]   = useState(0);
  const [paused,  setPaused]    = useState(false);
  const count                   = articles.length;

  const next = useCallback(() => setCurrent(c => (c + 1) % count), [count]);
  const prev = useCallback(() => setCurrent(c => (c - 1 + count) % count), [count]);

  // Auto-advance via a timeout that RESETS whenever the slide changes (manual nav
  // included). Keying on `current` keeps the timer and the progress bar in sync.
  useEffect(() => {
    if (paused || count <= 1) return;
    const id = setTimeout(next, AUTO_ADVANCE_MS);
    return () => clearTimeout(id);
  }, [paused, count, current, next]);

  if (count === 0) return null;

  return (
    <div
      className="relative rounded-2xl overflow-hidden group select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
      style={{ height: "clamp(320px, 42vw, 480px)" }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={e => {
        if (e.key === "ArrowLeft")  { e.preventDefault(); prev(); }
        if (e.key === "ArrowRight") { e.preventDefault(); next(); }
      }}
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured stories"
    >
      {/* ── Sliding track ── */}
      <div
        className="flex h-full transition-transform duration-700 ease-in-out"
        style={{ transform: `translateX(-${current * 100}%)` }}
      >
        {articles.map((article, i) => (
          <div key={article.link} className="relative w-full h-full shrink-0">
            <img
              src={article.image}
              alt={article.title}
              className="w-full h-full object-cover"
              loading={i === 0 ? "eager" : "lazy"}
            />
            {/* Layered scrim for legibility across any background image:
                (1) full-height base gradient, (2) stronger bottom gradient where text sits */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/10" />
            <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/90 via-black/55 to-transparent" />

            {/* Paywall badge — top-right corner of slide image */}
            {article.isPaywall && (
              <div className="absolute top-3 right-3 z-10">
                <span className="flex items-center gap-1 bg-amber-500/95 text-white text-[10px] font-semibold px-2 py-1 rounded-full backdrop-blur-sm shadow-sm">
                  <Lock className="w-2.5 h-2.5" /> Sub
                </span>
              </div>
            )}

            {/* Content */}
            <div className="absolute bottom-0 left-0 right-0 px-7 pb-7 pt-12">
              <div className="flex items-center gap-2 mb-2.5 flex-wrap [text-shadow:_0_1px_8px_rgb(0_0_0_/_60%)]">
                <span className="font-semibold text-white text-sm">{article.sourceName}</span>
                {article.category && (
                  <span className="px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-white text-[10px] font-medium [text-shadow:none]">
                    {article.category}
                  </span>
                )}
                <span className="text-white/70 text-xs ml-auto tabular-nums">{timeAgo(article.pubDate)}</span>
              </div>

              <a href={article.link} target="_blank" rel="noopener noreferrer">
                <h2 className="text-[22px] xl:text-[26px] font-bold text-white leading-snug line-clamp-2 hover:text-white/85 transition-colors [text-shadow:_0_2px_16px_rgb(0_0_0_/_75%),_0_1px_3px_rgb(0_0_0_/_90%)]">
                  {article.title}
                </h2>
              </a>

              {article.contentSnippet && (
                <p className="text-white/75 text-sm mt-1.5 line-clamp-1 [text-shadow:_0_1px_8px_rgb(0_0_0_/_70%)]">
                  {article.contentSnippet}
                </p>
              )}

              <div className="mt-3">
                <button
                  onClick={e => { e.stopPropagation(); onToggle(article.sourceName); }}
                  className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition-all backdrop-blur-sm ${
                    isFollowing(article.sourceName)
                      ? "border-white/50 text-white bg-white/20"
                      : "border-white/30 text-white/70 hover:text-white hover:border-white/50 bg-black/20"
                  }`}
                >
                  <Heart className={`w-3 h-3 ${isFollowing(article.sourceName) ? "fill-current" : ""}`} />
                  {isFollowing(article.sourceName) ? "Following" : "Follow"}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Prev / Next arrows (appear on hover) ── */}
      {count > 1 && (
        <>
          <button
            onClick={e => { e.stopPropagation(); prev(); }}
            className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm hover:bg-black/65 text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 z-10"
            aria-label="Previous story"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={e => { e.stopPropagation(); next(); }}
            className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm hover:bg-black/65 text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 z-10"
            aria-label="Next story"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {/* ── Slide counter / dots ── */}
      {count > 1 && (
        <div className="absolute bottom-5 right-7 flex items-center gap-1.5 z-10">
          {articles.map((_, i) => (
            <button
              key={i}
              onClick={e => { e.stopPropagation(); setCurrent(i); }}
              aria-label={`Go to story ${i + 1}`}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === current ? "bg-white w-5" : "bg-white/40 w-1.5 hover:bg-white/70"
              }`}
            />
          ))}
        </div>
      )}

      {/* Progress bar — thin strip at the top showing auto-advance progress */}
      {!paused && count > 1 && (
        <div
          key={current}
          className="absolute top-0 left-0 h-[3px] bg-white/50 z-10"
          style={{
            animation: `carousel-progress ${AUTO_ADVANCE_MS}ms linear forwards`,
          }}
        />
      )}

      <style>{`
        @keyframes carousel-progress {
          from { width: 0% }
          to   { width: 100% }
        }
      `}</style>
    </div>
  );
}
