/**
 * app/opengraph-image.tsx
 *
 * Homepage Open Graph / Twitter Card image — 1200 × 630 px.
 * Served at /opengraph-image and referenced automatically by Next.js
 * in both og:image and twitter:image meta tags.
 *
 * Runs on the Edge runtime so it's globally fast with zero cold-starts.
 * No DB access needed — pure branding / static content.
 */

import { ImageResponse } from "next/og";

export const runtime     = "edge";
export const alt         = "World News Feed";
export const size        = { width: 1200, height: 630 };
export const contentType = "image/png";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME?.trim()  || "Lumina";
const APP_URL  = process.env.NEXT_PUBLIC_APP_URL?.trim()   || "localhost:3000";

// Strip protocol for display
function displayDomain(url: string) {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

export default function Image() {
  const domain = displayDomain(APP_URL);

  return new ImageResponse(
    (
      <div
        style={{
          width:          1200,
          height:         630,
          display:        "flex",
          flexDirection:  "column",
          justifyContent: "space-between",
          background:     "linear-gradient(140deg, #05101f 0%, #0c1e3a 55%, #071629 100%)",
          padding:        "64px 72px",
          fontFamily:     "system-ui, -apple-system, sans-serif",
          position:       "relative",
          overflow:       "hidden",
        }}
      >
        {/* ── Decorative large circles (background depth) ── */}
        <div
          style={{
            position:     "absolute",
            right:        -120,
            top:          -120,
            width:        480,
            height:       480,
            borderRadius: "50%",
            background:   "radial-gradient(circle, rgba(37,99,235,0.18) 0%, transparent 70%)",
            display:      "flex",
          }}
        />
        <div
          style={{
            position:     "absolute",
            left:         -80,
            bottom:       -80,
            width:        340,
            height:       340,
            borderRadius: "50%",
            background:   "radial-gradient(circle, rgba(59,130,246,0.10) 0%, transparent 70%)",
            display:      "flex",
          }}
        />

        {/* ── Left accent bar ── */}
        <div
          style={{
            position:     "absolute",
            left:         0,
            top:          64,
            bottom:       64,
            width:        5,
            borderRadius: "0 4px 4px 0",
            background:   "linear-gradient(to bottom, #3b82f6, #1d4ed8)",
            display:      "flex",
          }}
        />

        {/* ── Top row: badge ── */}
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              display:      "flex",
              alignItems:   "center",
              gap:          8,
              background:   "rgba(59,130,246,0.15)",
              border:       "1px solid rgba(59,130,246,0.35)",
              borderRadius: 100,
              padding:      "6px 18px",
            }}
          >
            <div
              style={{
                width:        8,
                height:       8,
                borderRadius: "50%",
                background:   "#3b82f6",
                display:      "flex",
              }}
            />
            <span
              style={{
                color:         "#93c5fd",
                fontSize:      15,
                fontWeight:    700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              World News Aggregator
            </span>
          </div>
        </div>

        {/* ── Main content ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18, flex: 1, justifyContent: "center", paddingLeft: 16 }}>
          {/* App name */}
          <div
            style={{
              fontSize:      100,
              fontWeight:    800,
              color:         "#ffffff",
              lineHeight:    0.95,
              letterSpacing: "-3px",
              display:       "flex",
            }}
          >
            {APP_NAME}
          </div>

          {/* Tagline */}
          <div
            style={{
              fontSize:   32,
              fontWeight: 400,
              color:      "rgba(255,255,255,0.65)",
              lineHeight: 1.4,
              display:    "flex",
              maxWidth:   740,
            }}
          >
            Your news, your sources. A personal real-time news feed.
          </div>

          {/* Pill row */}
          <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
            {["No ads", "No algorithm", "No account"].map(label => (
              <div
                key={label}
                style={{
                  display:      "flex",
                  background:   "rgba(255,255,255,0.07)",
                  border:       "1px solid rgba(255,255,255,0.12)",
                  borderRadius: 100,
                  padding:      "5px 16px",
                  color:        "rgba(255,255,255,0.55)",
                  fontSize:     15,
                  fontWeight:   500,
                }}
              >
                {label}
              </div>
            ))}
          </div>
        </div>

        {/* ── Bottom row: domain ── */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, paddingLeft: 16 }}>
          <div
            style={{
              width:        6,
              height:       6,
              borderRadius: "50%",
              background:   "#3b82f6",
              display:      "flex",
            }}
          />
          <span
            style={{
              color:      "rgba(255,255,255,0.35)",
              fontSize:   20,
              fontWeight: 500,
              letterSpacing: "0.02em",
            }}
          >
            {domain}
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
