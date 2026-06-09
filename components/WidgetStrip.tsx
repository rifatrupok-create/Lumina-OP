"use client";

/**
 * WidgetStrip — Live weather + market ticker strip.
 *
 * City coverage: all ~220 world cities in lib/cities.ts
 * City selection: searchable combobox (type to filter by name or country)
 * Weather card: shows local city time alongside conditions
 *
 * sidebar=true  → always stacked expanded cards (desktop sidebar)
 * sidebar=false → toggleable minimal chip row / expanded two-card grid (mobile/homepage)
 */

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Wind, Maximize2, Minimize2, Search, X } from "lucide-react";
import type { WeatherData } from "@/app/api/widgets/weather/route";
import type { MarketsData, TickerData } from "@/app/api/widgets/markets/route";
import { WORLD_CITIES_SORTED, type WorldCity } from "@/lib/cities";

// Default city on first load
const DEFAULT_CITY: WorldCity = WORLD_CITIES_SORTED.find(c => c.name === "New York")
  ?? WORLD_CITIES_SORTED[0];

// ── Helpers ───────────────────────────────────────────────────────────────────

function wmoEmoji(code: number): string {
  if (code === 0)  return "☀️";
  if (code === 1)  return "🌤";
  if (code === 2)  return "⛅";
  if (code === 3)  return "☁️";
  if (code <= 48)  return "🌫";
  if (code <= 55)  return "🌦";
  if (code <= 65)  return "🌧";
  if (code <= 67)  return "🌨";
  if (code <= 75)  return "❄️";
  if (code <= 82)  return "🌦";
  if (code <= 86)  return "❄️";
  return "⛈";
}

function fmtPrice(price: number): string {
  if (price >= 10_000) return `$${price.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
  if (price >= 1_000)  return `$${price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (price >= 1)      return `$${price.toFixed(2)}`;
  return `$${price.toFixed(4)}`;
}

function fmtPct(pct: number): string {
  return `${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%`;
}

function updatedLabel(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (mins < 1)  return "just now";
  if (mins < 60) return `${mins}m ago`;
  return `${Math.floor(mins / 60)}h ago`;
}

function fmtCityTime(tz: string, now: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    hour:   "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
}

// ── CityPicker combobox ───────────────────────────────────────────────────────

interface CityPickerProps {
  city:      WorldCity;
  onChange:  (city: WorldCity) => void;
  /** "button" → compact button (minimal chip); "input" → full searchable combobox card */
  variant?:  "button" | "input";
}

function CityPicker({ city, onChange, variant = "input" }: CityPickerProps) {
  const [open,  setOpen]  = useState(false);
  const [query, setQuery] = useState("");
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef   = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    if (!query.trim()) return WORLD_CITIES_SORTED.slice(0, 80);
    const q = query.toLowerCase();
    return WORLD_CITIES_SORTED.filter(
      c => c.name.toLowerCase().includes(q) || c.country.toLowerCase().includes(q)
    ).slice(0, 80);
  }, [query]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handle = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open]);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  if (variant === "button") {
    /* Compact inline select for the minimal chip row on mobile */
    return (
      <select
        value={city.name + "||" + city.country}
        onChange={e => {
          const [name, country] = e.target.value.split("||");
          const found = WORLD_CITIES_SORTED.find(c => c.name === name && c.country === country);
          if (found) onChange(found);
        }}
        className="text-[var(--color-muted)] bg-transparent border-none outline-none cursor-pointer text-xs max-w-[110px]"
        aria-label="Select city"
      >
        {WORLD_CITIES_SORTED.map(c => (
          <option key={`${c.name}-${c.country}`} value={c.name + "||" + c.country}>
            {c.name}
          </option>
        ))}
      </select>
    );
  }

  /* Full searchable combobox for card view */
  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="text-left group"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="text-sm font-semibold text-[var(--color-text)] group-hover:text-[var(--color-accent)] transition block leading-tight">
          {city.name}
        </span>
        <span className="text-[10px] text-[var(--color-muted)] leading-tight flex items-center gap-1">
          {city.country}
          <Search className="w-2.5 h-2.5 opacity-50" />
        </span>
      </button>

      {open && (
        <div className="absolute z-50 left-0 top-full mt-1.5 w-64 bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl shadow-xl overflow-hidden">
          {/* Search input */}
          <div className="p-2 border-b border-[var(--color-border)] flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-[var(--color-muted)] shrink-0" />
            <input
              ref={inputRef}
              type="text"
              placeholder="Search cities or countries…"
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="flex-1 text-xs bg-transparent text-[var(--color-text)] placeholder-[var(--color-muted)] outline-none"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} className="text-[var(--color-muted)] hover:text-[var(--color-text)] transition">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* City list */}
          <div className="max-h-56 overflow-y-auto" role="listbox">
            {filtered.map(c => {
              const isSel = c.name === city.name && c.country === city.country;
              return (
                <button
                  key={`${c.name}-${c.country}`}
                  type="button"
                  role="option"
                  aria-selected={isSel}
                  onMouseDown={e => {
                    e.preventDefault();
                    onChange(c);
                    setOpen(false);
                    setQuery("");
                  }}
                  className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 transition ${
                    isSel
                      ? "bg-[var(--color-accent)]/8 text-[var(--color-accent)]"
                      : "text-[var(--color-text)] hover:bg-[var(--color-border)]/40"
                  }`}
                >
                  <span className="font-medium truncate">{c.name}</span>
                  <span className="text-[var(--color-muted)] shrink-0 text-[10px]">{c.country}</span>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="px-3 py-5 text-xs text-[var(--color-muted)] text-center">No cities found</p>
            )}
            {!query && (
              <p className="px-3 py-2 text-[10px] text-[var(--color-muted)]/50 text-center border-t border-[var(--color-border)]">
                {WORLD_CITIES_SORTED.length} cities · type to search
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function TickerChip({ t }: { t: TickerData }) {
  const up = t.changePct >= 0;
  return (
    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--color-card)] border border-[var(--color-border)] text-xs shrink-0">
      <span className="font-semibold text-[var(--color-text)]">{t.symbol}</span>
      <span className={`font-medium tabular-nums ${up ? "text-emerald-500" : "text-red-500"}`}>
        {up ? "▲" : "▼"} {Math.abs(t.changePct).toFixed(2)}%
      </span>
    </div>
  );
}

interface WeatherCardProps {
  w:           WeatherData & { emoji?: string };
  city:        WorldCity;
  onCityChange:(city: WorldCity) => void;
  cityTime?:   string; // pre-formatted local time for selected city
}

function WeatherCard({ w, city, onCityChange, cityTime }: WeatherCardProps) {
  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0 pr-3">
          <p className="text-[10px] font-bold tracking-widest uppercase text-[var(--color-muted)] mb-1.5">Weather</p>
          {/* Searchable city picker */}
          <CityPicker city={city} onChange={onCityChange} variant="input" />
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <span className="text-3xl leading-none">{w.emoji ?? wmoEmoji(w.conditionCode)}</span>
          {cityTime && (
            <span className="text-[10px] text-[var(--color-muted)] tabular-nums">{cityTime}</span>
          )}
        </div>
      </div>

      <div className="flex items-baseline gap-1.5">
        <span className="text-4xl font-bold tracking-tight text-[var(--color-text)]">{w.temp}°</span>
        <span className="text-lg text-[var(--color-muted)] font-light">C</span>
      </div>

      <div className="space-y-1">
        <p className="text-sm text-[var(--color-text)]">{w.condition}</p>
        <p className="text-xs text-[var(--color-muted)]">Feels like {w.feelsLike}°C</p>
      </div>

      <div className="flex items-center gap-4 pt-1 text-xs text-[var(--color-muted)] border-t border-[var(--color-border)]">
        <span>H {w.tempMax}°&nbsp;&nbsp;L {w.tempMin}°</span>
        <span className="flex items-center gap-1">
          <Wind className="w-3 h-3" /> {w.windKph} km/h
        </span>
      </div>

      <p className="text-[10px] text-[var(--color-muted)]/50">
        Open-Meteo · {updatedLabel(w.updatedAt)}
      </p>
    </div>
  );
}

function MarketsCard({ m }: { m: MarketsData }) {
  const all = [...m.stocks, ...m.crypto];
  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-bold tracking-widest uppercase text-[var(--color-muted)]">Markets</p>
        <p className="text-[10px] text-[var(--color-muted)]/60">{updatedLabel(m.updatedAt)}</p>
      </div>

      <div className="space-y-3">
        {all.map(t => {
          const up = t.changePct >= 0;
          return (
            <div key={t.symbol} className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-semibold text-sm text-[var(--color-text)] w-10 shrink-0">{t.symbol}</span>
                <span className="text-xs text-[var(--color-muted)] truncate">{t.name}</span>
                {t.type === "crypto" && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[var(--color-border)] text-[var(--color-muted)] shrink-0">CRYPTO</span>
                )}
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-sm font-medium tabular-nums text-[var(--color-text)]">{fmtPrice(t.price)}</span>
                <span className={`text-xs font-semibold tabular-nums w-14 text-right ${up ? "text-emerald-500" : "text-red-500"}`}>
                  {fmtPct(t.changePct)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[10px] text-[var(--color-muted)]/50 pt-1 border-t border-[var(--color-border)]">
        Stocks ~15 min delayed (Alpha Vantage) · Crypto live (CoinGecko)
      </p>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface WidgetStripProps {
  /** sidebar=true: always shows expanded cards stacked, no toggle */
  sidebar?: boolean;
}

export function WidgetStrip({ sidebar = false }: WidgetStripProps) {
  const [mounted,        setMounted]        = useState(false);
  const [mode,           setMode]           = useState<"minimal" | "full">("minimal");
  const [selectedCity,   setSelectedCity]   = useState<WorldCity>(DEFAULT_CITY);
  const [weather,        setWeather]        = useState<(WeatherData & { emoji?: string }) | null>(null);
  const [markets,        setMarkets]        = useState<MarketsData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [marketsLoading, setMarketsLoading] = useState(true);
  const [clockNow,       setClockNow]       = useState<Date | null>(null);

  // ── Minute-aligned clock for city local time display ──────────────────────
  useEffect(() => {
    setClockNow(new Date());
    let interval: ReturnType<typeof setInterval>;
    const msToNext = 60_000 - (Date.now() % 60_000);
    const timeout = setTimeout(() => {
      setClockNow(new Date());
      interval = setInterval(() => setClockNow(new Date()), 60_000);
    }, msToNext);
    return () => { clearTimeout(timeout); if (interval) clearInterval(interval); };
  }, []);

  // ── Restore preferences ───────────────────────────────────────────────────
  useEffect(() => {
    setMounted(true);
    const savedMode = localStorage.getItem("lumina_widget_mode");
    if (savedMode === "full" || savedMode === "minimal") setMode(savedMode);

    // Saved city name (new format) — gracefully handles old numeric index
    const savedCityName = localStorage.getItem("lumina_widget_city_name");
    if (savedCityName) {
      const found = WORLD_CITIES_SORTED.find(c => c.name === savedCityName);
      if (found) setSelectedCity(found);
    }
  }, []);

  useEffect(() => {
    if (mounted) localStorage.setItem("lumina_widget_mode", mode);
  }, [mode, mounted]);

  useEffect(() => {
    if (mounted) localStorage.setItem("lumina_widget_city_name", selectedCity.name);
  }, [selectedCity, mounted]);

  // ── Fetch weather whenever city changes ───────────────────────────────────
  useEffect(() => {
    if (!mounted) return;
    setWeatherLoading(true);
    setWeather(null);
    fetch(`/api/widgets/weather?lat=${selectedCity.lat}&lon=${selectedCity.lon}`)
      .then(r => r.json())
      .then(data => { if (!data.error) setWeather(data); })
      .catch(() => {})
      .finally(() => setWeatherLoading(false));
  }, [selectedCity, mounted]);

  // ── Fetch markets once on mount ───────────────────────────────────────────
  useEffect(() => {
    if (!mounted) return;
    fetch("/api/widgets/markets")
      .then(r => r.json())
      .then(data => setMarkets(data))
      .catch(() => {})
      .finally(() => setMarketsLoading(false));
  }, [mounted]);

  if (!mounted) return null;

  const allTickers = [...(markets?.stocks ?? []), ...(markets?.crypto ?? [])];
  const cityTime   = clockNow ? fmtCityTime(selectedCity.tz, clockNow) : undefined;

  // ── Sidebar variant (desktop right rail) ─────────────────────────────────
  if (sidebar) {
    return (
      <div className="space-y-3">
        {weatherLoading ? (
          <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-4 animate-pulse space-y-3">
            <div className="h-3 w-16 bg-[var(--color-border)] rounded" />
            <div className="h-10 w-20 bg-[var(--color-border)] rounded" />
            <div className="h-3 w-24 bg-[var(--color-border)] rounded" />
          </div>
        ) : weather ? (
          <WeatherCard w={weather} city={selectedCity} onCityChange={setSelectedCity} cityTime={cityTime} />
        ) : (
          <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-4">
            <p className="text-[10px] font-bold tracking-widest uppercase text-[var(--color-muted)] mb-2">Weather</p>
            <CityPicker city={selectedCity} onChange={setSelectedCity} variant="input" />
            <p className="text-xs text-[var(--color-muted)] mt-3">Unavailable</p>
          </div>
        )}

        {marketsLoading ? (
          <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-4 animate-pulse space-y-3">
            <div className="h-3 w-16 bg-[var(--color-border)] rounded" />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-4 bg-[var(--color-border)] rounded" />
            ))}
          </div>
        ) : markets ? (
          <MarketsCard m={markets} />
        ) : null}
      </div>
    );
  }

  // ── Strip / inline variant (homepage, mobile + smaller desktop) ──────────
  return (
    <div className="max-w-3xl mx-auto px-6 pb-5">
      <div className="flex items-center justify-between mb-2.5">
        <p className="text-[10px] font-bold tracking-widest uppercase text-[var(--color-muted)]">Live</p>
        <button
          onClick={() => setMode(m => m === "minimal" ? "full" : "minimal")}
          className="hidden sm:flex items-center gap-1.5 text-[10px] text-[var(--color-muted)] hover:text-[var(--color-text)] transition px-2 py-1 rounded-full hover:bg-[var(--color-card)] border border-transparent hover:border-[var(--color-border)]"
        >
          {mode === "minimal"
            ? <><Maximize2 className="w-3 h-3" /> Expand</>
            : <><Minimize2 className="w-3 h-3" /> Compact</>}
        </button>
      </div>

      {mode === "minimal" ? (
        /* Minimal: single scrollable chip row */
        <div className="overflow-x-auto scrollbar-hide -mx-1 px-1">
          <div className="flex items-center gap-2 min-w-max py-0.5">
            {/* Weather chip with native select (works well on mobile) */}
            {weatherLoading ? (
              <div className="h-8 w-40 rounded-full bg-[var(--color-border)] animate-pulse shrink-0" />
            ) : weather ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--color-card)] border border-[var(--color-border)] text-xs shrink-0">
                <span className="text-base leading-none">{weather.emoji ?? wmoEmoji(weather.conditionCode)}</span>
                <span className="font-semibold text-[var(--color-text)]">{weather.temp}°C</span>
                {cityTime && <span className="text-[var(--color-muted)] tabular-nums">{cityTime}</span>}
                <CityPicker city={selectedCity} onChange={setSelectedCity} variant="button" />
                <span className="text-[var(--color-muted)]">H:{weather.tempMax}° L:{weather.tempMin}°</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--color-card)] border border-[var(--color-border)] text-xs shrink-0">
                <CityPicker city={selectedCity} onChange={setSelectedCity} variant="button" />
              </div>
            )}

            {allTickers.length > 0 && (
              <span className="text-[var(--color-border)] shrink-0 select-none">│</span>
            )}

            {marketsLoading
              ? Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-8 w-24 rounded-full bg-[var(--color-border)] animate-pulse shrink-0" />
                ))
              : allTickers.map(t => <TickerChip key={t.symbol} t={t} />)
            }
          </div>
        </div>
      ) : (
        /* Full: two expanded cards side-by-side */
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {weatherLoading ? (
            <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-4 animate-pulse space-y-3">
              <div className="h-3 w-16 bg-[var(--color-border)] rounded" />
              <div className="h-10 w-20 bg-[var(--color-border)] rounded" />
            </div>
          ) : weather ? (
            <WeatherCard w={weather} city={selectedCity} onCityChange={setSelectedCity} cityTime={cityTime} />
          ) : (
            <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-4">
              <p className="text-[10px] font-bold tracking-widest uppercase text-[var(--color-muted)] mb-2">Weather</p>
              <CityPicker city={selectedCity} onChange={setSelectedCity} variant="input" />
              <p className="text-xs text-[var(--color-muted)] mt-3">Unavailable</p>
            </div>
          )}

          {marketsLoading ? (
            <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-4 animate-pulse space-y-3">
              <div className="h-3 w-16 bg-[var(--color-border)] rounded" />
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-4 bg-[var(--color-border)] rounded" />
              ))}
            </div>
          ) : markets ? (
            <MarketsCard m={markets} />
          ) : (
            <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-4 text-center">
              <p className="text-xs text-[var(--color-muted)]">Markets unavailable</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
