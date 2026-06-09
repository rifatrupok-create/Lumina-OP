import { NextRequest, NextResponse } from "next/server";
import { rateLimit, clientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

// ── In-memory cache (persists for the life of the server process) ────────────
const cache = new Map<string, { data: WeatherData; expires: number }>();
const CACHE_MS = 30 * 60 * 1000; // 30 minutes

export interface WeatherData {
  temp: number;
  feelsLike: number;
  condition: string;
  conditionCode: number;
  windKph: number;
  tempMax: number;
  tempMin: number;
  city: string;
  updatedAt: string;
}

// WMO weather interpretation codes → human label + emoji
function wmoLabel(code: number): { label: string; emoji: string } {
  if (code === 0)              return { label: "Clear",          emoji: "☀️" };
  if (code === 1)              return { label: "Mainly Clear",   emoji: "🌤" };
  if (code === 2)              return { label: "Partly Cloudy",  emoji: "⛅" };
  if (code === 3)              return { label: "Overcast",       emoji: "☁️" };
  if (code <= 48)              return { label: "Foggy",          emoji: "🌫" };
  if (code <= 55)              return { label: "Drizzle",        emoji: "🌦" };
  if (code <= 65)              return { label: "Rain",           emoji: "🌧" };
  if (code <= 67)              return { label: "Freezing Rain",  emoji: "🌨" };
  if (code <= 75)              return { label: "Snow",           emoji: "❄️" };
  if (code === 77)             return { label: "Snow Grains",    emoji: "🌨" };
  if (code <= 82)              return { label: "Rain Showers",   emoji: "🌦" };
  if (code <= 86)              return { label: "Snow Showers",   emoji: "❄️" };
  if (code === 95)             return { label: "Thunderstorm",   emoji: "⛈" };
  return                              { label: "Stormy",         emoji: "⛈" };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lat = parseFloat(searchParams.get("lat") ?? "");
  const lon = parseFloat(searchParams.get("lon") ?? "");

  // Reject invalid / out-of-range coordinates (shrinks the abuse surface)
  if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return NextResponse.json({ error: "Valid lat and lon are required" }, { status: 400 });
  }

  // Round to 1 decimal (~11 km) — wider cache coverage, fewer upstream calls,
  // and far fewer distinct cache-miss keys an abuser could enumerate.
  const key = `${lat.toFixed(1)},${lon.toFixed(1)}`;
  const hit = cache.get(key);
  if (hit && Date.now() < hit.expires) {
    return NextResponse.json(hit.data);
  }

  // Rate limit per IP — only reached on a cache MISS, so warm cache hits stay free.
  if (!rateLimit(`weather:${clientIp(req)}`, 20, 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  try {
    // Open-Meteo — free, no API key, open source
    const weatherUrl =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,apparent_temperature,weathercode,windspeed_10m` +
      `&daily=temperature_2m_max,temperature_2m_min` +
      `&timezone=auto&forecast_days=1`;

    // Nominatim reverse geocoding (OpenStreetMap) — free, no key
    const geoUrl =
      `https://nominatim.openstreetmap.org/reverse` +
      `?lat=${lat}&lon=${lon}&format=json`;

    const [weatherRes, geoRes] = await Promise.all([
      fetch(weatherUrl, { next: { revalidate: 0 } }),
      fetch(geoUrl, {
        headers: {
          "User-Agent": "Lumina/1.0 (open-source news aggregator)",
          "Accept-Language": "en",
        },
        next: { revalidate: 0 },
      }),
    ]);

    const [weatherJson, geoJson] = await Promise.all([
      weatherRes.json(),
      geoRes.json().catch(() => ({})),  // geocoding is best-effort; never fatal
    ]);

    // Guard against malformed / rate-limited upstream payloads (would otherwise 500)
    if (!weatherJson?.current || !weatherJson?.daily?.temperature_2m_max) {
      return NextResponse.json({ error: "Weather upstream unavailable" }, { status: 502 });
    }

    const c = weatherJson.current;
    const d = weatherJson.daily;
    const { label, emoji } = wmoLabel(c.weathercode);

    const addr = geoJson.address ?? {};
    const city =
      addr.city ?? addr.town ?? addr.village ?? addr.county ?? addr.state ?? "Your Location";

    const data: WeatherData = {
      temp:          Math.round(c.temperature_2m),
      feelsLike:     Math.round(c.apparent_temperature),
      condition:     label,
      conditionCode: c.weathercode,
      windKph:       Math.round(c.windspeed_10m),
      tempMax:       Math.round(d.temperature_2m_max[0]),
      tempMin:       Math.round(d.temperature_2m_min[0]),
      city,
      updatedAt:     new Date().toISOString(),
    };

    // Also surface emoji so the client doesn't need to duplicate the mapping
    (data as WeatherData & { emoji: string }).emoji = emoji;

    cache.set(key, { data, expires: Date.now() + CACHE_MS });
    return NextResponse.json(data);
  } catch (err) {
    console.error("[weather widget]", err);
    return NextResponse.json({ error: "Failed to fetch weather" }, { status: 500 });
  }
}
