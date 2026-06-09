/**
 * Persistent feed-health + exponential backoff.
 *
 * Stored as a JSON map in the existing `SystemSetting` table (key `source_health`),
 * keyed by source id — no schema migration needed. Healthy feeds have no entry and
 * are checked every regular refresh. When a feed errors (404/403/timeout/parse), it
 * backs off so we stop hammering dead feeds:
 *   fail #1 → retry in 24h   ·   fail #2 → 7 days   ·   fail #3+ → monthly
 * A single successful fetch clears the entry (back to the regular interval).
 *
 * This only gates *fetching* — it never deletes stored articles.
 */
import { prisma } from "./prisma";

const KEY = "source_health";
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export interface HealthEntry {
  fails: number;          // consecutive failures
  lastError: string;      // e.g. "HTTP 404", "TIMEOUT"
  lastCheckedAt: string;  // ISO
  nextCheckAt: string;    // ISO — eligible to retry at/after this time
}
export type HealthMap = Record<string, HealthEntry>;

export async function loadHealth(): Promise<HealthMap> {
  const s = await prisma.systemSetting.findUnique({ where: { key: KEY } });
  if (!s) return {};
  try {
    return JSON.parse(s.value) as HealthMap;
  } catch {
    return {};
  }
}

export async function saveHealth(map: HealthMap): Promise<void> {
  await prisma.systemSetting.upsert({
    where: { key: KEY },
    update: { value: JSON.stringify(map) },
    create: { key: KEY, value: JSON.stringify(map) },
  });
}

/** A source is due when it has no health entry (healthy) or its backoff window has elapsed. */
export function isDue(entry: HealthEntry | undefined, now: number): boolean {
  if (!entry) return true;
  return new Date(entry.nextCheckAt).getTime() <= now;
}

/** Backoff window from the number of consecutive failures. */
function backoffMs(fails: number): number {
  if (fails <= 1) return 24 * HOUR; // after the 1st failure, retry in 24h
  if (fails === 2) return 7 * DAY;  // still failing at 24h → 7 days
  return 30 * DAY;                  // thereafter → monthly
}

/** Clear a source's failing state after a successful fetch. */
export function recordSuccess(map: HealthMap, id: string): void {
  if (map[id]) delete map[id];
}

/** Advance a source's backoff after a failed fetch. */
export function recordFailure(map: HealthMap, id: string, errorKind: string, now: number): void {
  const fails = (map[id]?.fails ?? 0) + 1;
  map[id] = {
    fails,
    lastError: errorKind || "ERROR",
    lastCheckedAt: new Date(now).toISOString(),
    nextCheckAt: new Date(now + backoffMs(fails)).toISOString(),
  };
}
