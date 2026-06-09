import { NextRequest, NextResponse } from "next/server";
import { rateLimit, clientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

// ── Rate-limit aware caching ──────────────────────────────────────────────────
// Alpha Vantage free tier: 25 req/day. We fetch 7 symbols per refresh.
// An 8h cache means at most ~3 refresh windows/day; a single-flight guard
// (below) ensures concurrent cold-cache callers trigger only ONE refresh, so
// worst case ≈ 7 × 3 = 21 calls/day  ✓ within the limit.
const STOCK_CACHE_MS  = 8  * 60 * 60 * 1000;  // 8 h (7 symbols × 3 windows = 21 req/day)
const CRYPTO_CACHE_MS = 10 * 60 * 1000;        // 10 min (CoinGecko is free/unlimited)

export interface TickerData {
  symbol:    string;
  name:      string;
  price:     number;
  change:    number;    // absolute (may be 0 for crypto — changePct is more reliable)
  changePct: number;    // 24-hour %
  currency:  string;
  type:      "stock" | "crypto";
}

export interface MarketsData {
  stocks:    TickerData[];
  crypto:    TickerData[];
  updatedAt: string;
  note?:     string;    // e.g. "Delayed 15 min" for stocks
}

// Module-level cache (lives for the server process lifetime)
let stocksCache:  { data: TickerData[]; expires: number } | null = null;
let cryptoCache:  { data: TickerData[]; expires: number } | null = null;

// Single-flight guards — concurrent callers on a cold/expired cache await ONE
// upstream fetch instead of each firing their own (protects the 25/day AV quota).
let stocksInFlight: Promise<TickerData[]> | null = null;
let cryptoInFlight: Promise<TickerData[]> | null = null;

// ── Stock fetcher (Alpha Vantage) ─────────────────────────────────────────────
const STOCK_SYMBOLS: { symbol: string; name: string }[] = [
  { symbol: "SPY",    name: "S&P 500"  },
  { symbol: "QQQ",    name: "NASDAQ"   },
  { symbol: "XIU.TO", name: "TSX"      },
  { symbol: "EWJ",    name: "Nikkei"   },  // iShares MSCI Japan ETF (Nikkei proxy)
  { symbol: "EWU",    name: "FTSE"     },  // iShares MSCI UK ETF (London FTSE proxy)
  { symbol: "GLD",    name: "Gold"     },  // SPDR Gold Shares ETF
  { symbol: "USO",    name: "Oil"      },  // United States Oil Fund (WTI proxy)
];

function fetchStocks(): Promise<TickerData[]> {
  if (stocksCache && Date.now() < stocksCache.expires) return Promise.resolve(stocksCache.data);
  if (stocksInFlight) return stocksInFlight;            // coalesce concurrent misses
  stocksInFlight = doFetchStocks().finally(() => { stocksInFlight = null; });
  return stocksInFlight;
}

async function doFetchStocks(): Promise<TickerData[]> {
  const key = process.env.ALPHA_VANTAGE_KEY;
  if (!key) {
    console.warn("[markets widget] ALPHA_VANTAGE_KEY not set — skipping stocks");
    return stocksCache?.data ?? [];
  }

  const results: TickerData[] = [];

  for (const { symbol, name } of STOCK_SYMBOLS) {
    try {
      const url =
        `https://www.alphavantage.co/query` +
        `?function=GLOBAL_QUOTE&symbol=${symbol}&apikey=${key}`;
      const res  = await fetch(url, { next: { revalidate: 0 } });
      const json = await res.json();

      // Handle rate-limit / error responses gracefully
      const q = json["Global Quote"];
      if (!q || !q["05. price"]) {
        if (json["Information"] || json["Note"]) {
          console.warn(`[markets widget] Alpha Vantage rate limit hit for ${symbol}`);
        }
        // Return stale data rather than nothing
        const stale = stocksCache?.data.find(t => t.symbol === symbol);
        if (stale) results.push(stale);
        continue;
      }

      results.push({
        symbol,
        name,
        price:     parseFloat(q["05. price"]),
        change:    parseFloat(q["09. change"]),
        changePct: parseFloat((q["10. change percent"] as string).replace("%", "")),
        currency:  "USD",
        type:      "stock",
      });
    } catch (err) {
      console.error(`[markets widget] Failed to fetch ${symbol}:`, err);
      const stale = stocksCache?.data.find(t => t.symbol === symbol);
      if (stale) results.push(stale);
    }
  }

  if (results.length > 0) {
    stocksCache = { data: results, expires: Date.now() + STOCK_CACHE_MS };
  }
  return results;
}

// ── Crypto fetcher (CoinGecko — free, no key) ─────────────────────────────────
function fetchCrypto(): Promise<TickerData[]> {
  if (cryptoCache && Date.now() < cryptoCache.expires) return Promise.resolve(cryptoCache.data);
  if (cryptoInFlight) return cryptoInFlight;
  cryptoInFlight = doFetchCrypto().finally(() => { cryptoInFlight = null; });
  return cryptoInFlight;
}

async function doFetchCrypto(): Promise<TickerData[]> {
  try {
    const url =
      `https://api.coingecko.com/api/v3/simple/price` +
      `?ids=bitcoin,ethereum&vs_currencies=usd&include_24hr_change=true`;
    const res  = await fetch(url, { next: { revalidate: 0 } });
    const json = await res.json();

    const results: TickerData[] = ([
      {
        symbol:    "BTC",
        name:      "Bitcoin",
        price:     json.bitcoin?.usd              ?? 0,
        change:    0,
        changePct: json.bitcoin?.usd_24h_change   ?? 0,
        currency:  "USD",
        type:      "crypto" as const,
      },
      {
        symbol:    "ETH",
        name:      "Ethereum",
        price:     json.ethereum?.usd             ?? 0,
        change:    0,
        changePct: json.ethereum?.usd_24h_change  ?? 0,
        currency:  "USD",
        type:      "crypto" as const,
      },
    ] as TickerData[]).filter(t => t.price > 0);

    cryptoCache = { data: results, expires: Date.now() + CRYPTO_CACHE_MS };
    return results;
  } catch (err) {
    console.error("[markets widget] CoinGecko error:", err);
    return cryptoCache?.data ?? [];
  }
}

// ── Route handler ─────────────────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  if (!rateLimit(`markets:${clientIp(req)}`, 30, 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const [stocks, crypto] = await Promise.all([fetchStocks(), fetchCrypto()]);

  const data: MarketsData = {
    stocks,
    crypto,
    updatedAt: new Date().toISOString(),
    note:      "Stocks: ~15 min delayed (Alpha Vantage). Crypto: live (CoinGecko).",
  };

  return NextResponse.json(data);
}
