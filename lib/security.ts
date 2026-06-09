/**
 * Shared security / validation helpers for public-facing API routes.
 */

/** Parse an int from a query param, clamped to [min, max] with a safe fallback. */
export function safeParseInt(
  raw: string | null,
  fallback: number,
  min: number,
  max: number
): number {
  const n = parseInt(raw ?? "", 10);
  if (Number.isNaN(n)) return fallback;
  return Math.min(Math.max(n, min), max);
}

/** True if a dotted-quad IPv4 string is in a private / loopback / link-local / metadata range. */
function isPrivateIpv4(a: number, b: number): boolean {
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 169 && b === 254) return true;   // link-local + cloud metadata 169.254.169.254
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // carrier-grade NAT 100.64/10
  if (a === 0) return true;
  return false;
}

/**
 * Normalize a hostname into a dotted-quad IPv4 if it is expressed as a single
 * integer (decimal 2130706433), hex (0x7f000001), octal (0177.0.0.1 parts), or
 * an IPv4-mapped IPv6 literal (::ffff:127.0.0.1). Returns null if not an IPv4 form.
 */
function asIpv4(host: string): [number, number, number, number] | null {
  // IPv4-mapped IPv6, e.g. ::ffff:169.254.169.254  or  [::ffff:a.b.c.d]
  const mapped = host.replace(/^\[|\]$/g, "").match(/::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/i);
  if (mapped) host = mapped[1];

  // Dotted quad (each octet may be decimal, 0x-hex, or 0-prefixed octal)
  if (host.includes(".")) {
    const parts = host.split(".");
    if (parts.length === 4) {
      const nums = parts.map(p => {
        if (/^0x[0-9a-f]+$/i.test(p)) return parseInt(p, 16);
        if (/^0[0-7]+$/.test(p))      return parseInt(p, 8);
        if (/^\d+$/.test(p))          return parseInt(p, 10);
        return NaN;
      });
      if (nums.every(n => n >= 0 && n <= 255)) {
        return [nums[0], nums[1], nums[2], nums[3]];
      }
    }
    return null;
  }

  // Single integer form (decimal / hex / octal) → unpack to 4 octets
  let n: number | null = null;
  if (/^0x[0-9a-f]+$/i.test(host)) n = parseInt(host, 16);
  else if (/^0[0-7]+$/.test(host)) n = parseInt(host, 8);
  else if (/^\d+$/.test(host))     n = parseInt(host, 10);
  if (n !== null && n >= 0 && n <= 0xffffffff) {
    return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  }
  return null;
}

/**
 * Best-effort synchronous SSRF guard. Returns true only for public http(s) URLs.
 * Blocks localhost, link-local, cloud-metadata, and private IP literals — including
 * decimal/hex/octal and IPv4-mapped-IPv6 encodings. Does NOT resolve DNS; pair with
 * resolvesToPrivate() before trusting a fetch to an attacker-supplied host.
 */
export function isFetchableUrl(raw: string): boolean {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }

  if (u.protocol !== "http:" && u.protocol !== "https:") return false;

  const host = u.hostname.toLowerCase();

  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host === "[::1]" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localhost")
  ) {
    return false;
  }

  // IPv4 in any literal encoding (dotted, decimal, hex, octal, mapped-IPv6)
  const v4 = asIpv4(host);
  if (v4 && isPrivateIpv4(v4[0], v4[1])) return false;

  // IPv6 unique-local (fc00::/7) and link-local (fe80::/10)
  const h6 = host.replace(/^\[|\]$/g, "");
  if (h6.startsWith("fc") || h6.startsWith("fd") || h6.startsWith("fe80")) {
    return false;
  }

  return true;
}

/**
 * Resolves the URL's hostname via DNS and returns true if ANY resolved address
 * is private/loopback/link-local. Use before fetching attacker-supplied URLs to
 * defeat hostname→private-IP tricks (e.g. internal.attacker.com → 10.0.0.5).
 * Fails closed (returns true / "private") on resolution error.
 */
export async function resolvesToPrivate(raw: string): Promise<boolean> {
  let host: string;
  try {
    host = new URL(raw).hostname;
  } catch {
    return true;
  }
  try {
    const dns = await import("node:dns/promises");
    const records = await dns.lookup(host, { all: true });
    for (const { address } of records) {
      const v4 = asIpv4(address.toLowerCase());
      if (v4 && isPrivateIpv4(v4[0], v4[1])) return true;
      const a = address.toLowerCase();
      if (a === "::1" || a.startsWith("fc") || a.startsWith("fd") || a.startsWith("fe80")) return true;
    }
    return false;
  } catch {
    return true; // can't resolve → treat as unsafe
  }
}

/** Async SSRF guard: synchronous literal checks PLUS DNS resolution. */
export async function isFetchableUrlStrict(raw: string): Promise<boolean> {
  if (!isFetchableUrl(raw)) return false;
  return !(await resolvesToPrivate(raw));
}

/**
 * Tiny in-memory rate limiter (per server instance).
 * Best-effort on serverless — instances are ephemeral and not shared — but it
 * meaningfully slows bursty abuse from a single client without external infra.
 */
const hits = new Map<string, number[]>();

export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) {
    hits.set(key, arr);
    return false; // blocked
  }
  arr.push(now);
  hits.set(key, arr);

  // Opportunistic cleanup so the map can't grow unbounded
  if (hits.size > 5000) {
    for (const [k, v] of hits) {
      if (v.every((t) => now - t >= windowMs)) hits.delete(k);
    }
  }
  return true; // allowed
}

/**
 * Extracts the best-guess client IP from a request's forwarding headers.
 * Prefers `x-real-ip` — on most hosting platforms it is SET BY THE PLATFORM proxy and
 * can't be forged by the client, unlike the first `x-forwarded-for` entry,
 * which a client can prepend to skew rate-limit and like-dedup keys.
 */
export function clientIp(req: Request): string {
  const real = req.headers.get("x-real-ip");
  if (real) return real.trim();
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return "unknown";
}
