"use client";

/**
 * WorldClocks — covers all 34 UTC offsets (UTC−11 through UTC+14).
 *
 * compact=true  → mobile: horizontal scrollable chip strip (all 34, scroll to explore)
 * compact=false → desktop sidebar card: 3-column grid, first 12 visible by default,
 *                 "Show all 34 timezones" expander for the full list.
 *
 * Day badges ("+1" / "−1") appear whenever the remote date differs from the user's
 * local date, so travellers and schedulers can immediately spot the day boundary.
 */

import React, { useState, useEffect } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

interface ClockEntry {
  city:   string;   // Full city / place name
  tz:     string;   // IANA timezone identifier
  offset: string;   // Static UTC-offset label
}

/**
 * One representative city per standard UTC offset, ordered west → east.
 * Half-hour and quarter-hour offsets are included.
 */
const CLOCKS_34: ClockEntry[] = [
  { city: "Pago Pago",    tz: "Pacific/Pago_Pago",               offset: "UTC−11"    },
  { city: "Honolulu",     tz: "Pacific/Honolulu",                 offset: "UTC−10"    },
  { city: "Marquesas",    tz: "Pacific/Marquesas",                offset: "UTC−9:30"  },
  { city: "Anchorage",    tz: "America/Anchorage",                offset: "UTC−9"     },
  { city: "Los Angeles",  tz: "America/Los_Angeles",              offset: "UTC−8"     },
  { city: "Denver",       tz: "America/Denver",                   offset: "UTC−7"     },
  { city: "Chicago",      tz: "America/Chicago",                  offset: "UTC−6"     },
  { city: "New York",     tz: "America/New_York",                 offset: "UTC−5"     },
  { city: "Halifax",      tz: "America/Halifax",                  offset: "UTC−4"     },
  { city: "St. John's",   tz: "America/St_Johns",                 offset: "UTC−3:30"  },
  { city: "Buenos Aires", tz: "America/Argentina/Buenos_Aires",   offset: "UTC−3"     },
  { city: "Noronha",      tz: "America/Noronha",                  offset: "UTC−2"     },
  { city: "Azores",       tz: "Atlantic/Azores",                  offset: "UTC−1"     },
  { city: "London",       tz: "Europe/London",                    offset: "UTC±0"     },
  { city: "Paris",        tz: "Europe/Paris",                     offset: "UTC+1"     },
  { city: "Cairo",        tz: "Africa/Cairo",                     offset: "UTC+2"     },
  { city: "Moscow",       tz: "Europe/Moscow",                    offset: "UTC+3"     },
  { city: "Tehran",       tz: "Asia/Tehran",                      offset: "UTC+3:30"  },
  { city: "Dubai",        tz: "Asia/Dubai",                       offset: "UTC+4"     },
  { city: "Kabul",        tz: "Asia/Kabul",                       offset: "UTC+4:30"  },
  { city: "Karachi",      tz: "Asia/Karachi",                     offset: "UTC+5"     },
  { city: "Mumbai",       tz: "Asia/Kolkata",                     offset: "UTC+5:30"  },
  { city: "Kathmandu",    tz: "Asia/Kathmandu",                   offset: "UTC+5:45"  },
  { city: "Dhaka",        tz: "Asia/Dhaka",                       offset: "UTC+6"     },
  { city: "Yangon",       tz: "Asia/Yangon",                      offset: "UTC+6:30"  },
  { city: "Bangkok",      tz: "Asia/Bangkok",                     offset: "UTC+7"     },
  { city: "Singapore",    tz: "Asia/Singapore",                   offset: "UTC+8"     },
  { city: "Tokyo",        tz: "Asia/Tokyo",                       offset: "UTC+9"     },
  { city: "Adelaide",     tz: "Australia/Adelaide",               offset: "UTC+9:30"  },
  { city: "Sydney",       tz: "Australia/Sydney",                 offset: "UTC+10"    },
  { city: "Honiara",      tz: "Pacific/Guadalcanal",              offset: "UTC+11"    },
  { city: "Auckland",     tz: "Pacific/Auckland",                 offset: "UTC+12"    },
  { city: "Apia",         tz: "Pacific/Apia",                     offset: "UTC+13"    },
  { city: "Kiritimati",   tz: "Pacific/Kiritimati",               offset: "UTC+14"    },
];

const DEFAULT_VISIBLE = 12; // first 12 in sidebar before "Show all"

// ── Helpers ──────────────────────────────────────────────────────────────────

function fmtTime(tz: string, now: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    hour:   "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
}

/**
 * Returns the day difference between `tz` and the user's local timezone.
 * +1 → tomorrow there, −1 → yesterday there.
 */
function getDayOffset(tz: string, now: Date): number {
  try {
    const toDateStr = (timezone: string) =>
      new Intl.DateTimeFormat("en-CA", {
        timeZone: timezone,
        year: "numeric", month: "2-digit", day: "2-digit",
      }).format(now);
    const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const diff = new Date(toDateStr(tz)).getTime() - new Date(toDateStr(localTz)).getTime();
    return Math.round(diff / 86_400_000);
  } catch {
    return 0;
  }
}

// ── Sub-components ────────────────────────────────────────────────────────────

function DayBadge({ offset }: { offset: number }) {
  if (offset === 0) return null;
  return (
    <span
      aria-label={offset > 0 ? "tomorrow" : "yesterday"}
      className={`ml-0.5 text-[9px] font-bold px-1 py-px rounded leading-none shrink-0 ${
        offset > 0
          ? "bg-sky-500/15 text-sky-500"
          : "bg-orange-500/15 text-orange-500"
      }`}
    >
      {offset > 0 ? `+${offset}` : `${offset}`}
    </span>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function WorldClocks({ compact = false }: { compact?: boolean }) {
  const [now,      setNow]      = useState<Date | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setNow(new Date());
    let interval: ReturnType<typeof setInterval>;
    // Align first tick to the next real minute boundary so flip is exact
    const msToNext = 60_000 - (Date.now() % 60_000);
    const timeout = setTimeout(() => {
      setNow(new Date());
      interval = setInterval(() => setNow(new Date()), 60_000);
    }, msToNext);
    return () => { clearTimeout(timeout); if (interval) clearInterval(interval); };
  }, []);

  if (!now) return null; // avoid SSR hydration mismatch

  // ── Compact: scrollable horizontal chip strip (mobile) ────────────────────
  if (compact) {
    return (
      <div className="overflow-x-auto scrollbar-hide -mx-1 px-1">
        <div className="flex items-center gap-2 min-w-max py-0.5">
          {CLOCKS_34.map(({ city, tz, offset }) => {
            const dayOff = getDayOffset(tz, now);
            return (
              <div
                key={tz}
                title={`${city} · ${offset}`}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--color-card)] border border-[var(--color-border)] text-xs shrink-0"
              >
                <span className="text-[var(--color-muted)] font-medium">{city}</span>
                <span className="font-semibold tabular-nums text-[var(--color-text)]">{fmtTime(tz, now)}</span>
                <DayBadge offset={dayOff} />
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ── Expanded: 3-column sidebar card with collapsible "Show all" ────────────
  const visibleClocks = expanded ? CLOCKS_34 : CLOCKS_34.slice(0, DEFAULT_VISIBLE);

  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[var(--color-border)] flex items-center justify-between">
        <p className="text-[10px] font-bold tracking-widest uppercase text-[var(--color-muted)]">World Time</p>
        <span className="text-[10px] text-[var(--color-muted)]/60">all timezones</span>
      </div>

      {/* Clock grid — 3 columns */}
      <div className="p-3 grid grid-cols-3 gap-x-3 gap-y-3">
        {visibleClocks.map(({ city, tz, offset }) => {
          const dayOff = getDayOffset(tz, now);
          return (
            <div key={tz} className="flex flex-col min-w-0" title={`${city} · ${offset}`}>
              <span className="text-[9px] text-[var(--color-muted)] truncate leading-tight">{city}</span>
              <div className="flex items-center gap-0.5 mt-0.5">
                <span className="text-[13px] font-semibold tabular-nums text-[var(--color-text)] leading-tight">
                  {fmtTime(tz, now)}
                </span>
                <DayBadge offset={dayOff} />
              </div>
              <span className="text-[8px] text-[var(--color-muted)]/50 leading-tight mt-px">{offset}</span>
            </div>
          );
        })}
      </div>

      {/* Expand / collapse toggle */}
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center justify-center gap-1.5 py-2.5 border-t border-[var(--color-border)] text-[11px] text-[var(--color-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-border)]/20 transition"
        aria-expanded={expanded}
      >
        {expanded
          ? <><ChevronUp className="w-3 h-3" /> Show fewer</>
          : <><ChevronDown className="w-3 h-3" /> Show all 34 timezones</>
        }
      </button>
    </div>
  );
}
