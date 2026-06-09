/**
 * app/story/[slug]/opengraph-image.tsx
 *
 * Per-story Open Graph / Twitter Card image — 1200 × 630 px.
 * Served at /story/[slug]/opengraph-image.
 *
 * Shows the article title, source, and category on a branded dark background.
 * If the article has an image URL it is rendered as a right-side panel.
 *
 * Uses Node.js runtime (not edge) because it queries Prisma.
 */

import { ImageResponse } from "next/og";
import { prisma } from "@/lib/prisma";

export const alt         = "Story preview";
export const size        = { width: 1200, height: 630 };
export const contentType = "image/png";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME?.trim()  || "Lumina";
const APP_URL  = process.env.NEXT_PUBLIC_APP_URL?.trim()   || "localhost:3000";

function displayDomain(url: string) {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

/** Truncate text to a max length with an ellipsis */
function truncate(str: string, max: number) {
  return str.length <= max ? str : str.slice(0, max - 1) + "…";
}

export default async function Image({ params }: { params: { slug: string } }) {
  const domain = displayDomain(APP_URL);

  // Fetch story from DB — fall back to generic card on miss
  let title    = "Breaking news from around the world.";
  let source   = APP_NAME;
  let category = "World News";
  let imageUrl: string | null = null;

  try {
    const story = await prisma.storySnapshot.findUnique({
      where:  { slug: params.slug },
      select: { title: true, source: true, category: true, imageUrl: true },
    });
    if (story) {
      title    = story.title;
      source   = story.source   ?? APP_NAME;
      category = story.category ?? "News";
      imageUrl = story.imageUrl ?? null;
    }
  } catch {
    // DB unavailable at build time — use defaults
  }

  const hasImage = !!imageUrl;

  return new ImageResponse(
    (
      <div
        style={{
          width:          1200,
          height:         630,
          display:        "flex",
          background:     "linear-gradient(140deg, #05101f 0%, #0c1e3a 55%, #071629 100%)",
          fontFamily:     "system-ui, -apple-system, sans-serif",
          position:       "relative",
          overflow:       "hidden",
        }}
      >
        {/* ── Decorative circles ── */}
        <div
          style={{
            position:     "absolute",
            right:        hasImage ? 620 : -80,
            top:          -100,
            width:        380,
            height:       380,
            borderRadius: "50%",
            background:   "radial-gradient(circle, rgba(37,99,235,0.2) 0%, transparent 70%)",
            display:      "flex",
          }}
        />

        {/* ── Left accent bar ── */}
        <div
          style={{
            position:     "absolute",
            left:         0,
            top:          60,
            bottom:       60,
            width:        5,
            borderRadius: "0 4px 4px 0",
            background:   "linear-gradient(to bottom, #3b82f6, #1d4ed8)",
            display:      "flex",
          }}
        />

        {/* ── Text panel (left, takes full width if no image, else 600px) ── */}
        <div
          style={{
            display:        "flex",
            flexDirection:  "column",
            justifyContent: "space-between",
            padding:        "56px 60px 56px 72px",
            width:          hasImage ? 620 : 1200,
            height:         630,
          }}
        >
          {/* Top row: source + category chips */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div
              style={{
                display:      "flex",
                background:   "rgba(59,130,246,0.15)",
                border:       "1px solid rgba(59,130,246,0.3)",
                borderRadius: 100,
                padding:      "5px 16px",
                color:        "#93c5fd",
                fontSize:     15,
                fontWeight:   700,
              }}
            >
              {truncate(source, 30)}
            </div>
            <div
              style={{
                display:      "flex",
                background:   "rgba(255,255,255,0.07)",
                border:       "1px solid rgba(255,255,255,0.12)",
                borderRadius: 100,
                padding:      "5px 14px",
                color:        "rgba(255,255,255,0.5)",
                fontSize:     14,
                fontWeight:   500,
              }}
            >
              {truncate(category, 20)}
            </div>
          </div>

          {/* Article title */}
          <div
            style={{
              display:         "flex",
              fontSize:        hasImage ? 40 : 52,
              fontWeight:      700,
              color:           "#ffffff",
              lineHeight:      1.25,
              letterSpacing:   "-0.5px",
              flex:            1,
              alignItems:      "center",
              paddingTop:      24,
              paddingBottom:   24,
              overflow:        "hidden",
            }}
          >
            <span
              style={{
                display:           "-webkit-box",
                WebkitLineClamp:   hasImage ? 4 : 3,
                WebkitBoxOrient:   "vertical",
                overflow:          "hidden",
              }}
            >
              {truncate(title, hasImage ? 200 : 160)}
            </span>
          </div>

          {/* Bottom: app branding */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div
                style={{
                  width:        6,
                  height:       6,
                  borderRadius: "50%",
                  background:   "#3b82f6",
                  display:      "flex",
                }}
              />
              <span style={{ color: "rgba(255,255,255,0.3)", fontSize: 17, fontWeight: 500 }}>
                {domain}
              </span>
            </div>
            <span
              style={{
                color:         "rgba(255,255,255,0.25)",
                fontSize:      15,
                fontWeight:    600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              {APP_NAME}
            </span>
          </div>
        </div>

        {/* ── Right image panel (only when article has an image) ── */}
        {hasImage && (
          <div
            style={{
              position: "absolute",
              right:    0,
              top:      0,
              width:    580,
              height:   630,
              display:  "flex",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl!}
              alt=""
              style={{
                width:      "100%",
                height:     "100%",
                objectFit:  "cover",
              }}
            />
            {/* Gradient fade on left edge so text panel blends into image */}
            <div
              style={{
                position:   "absolute",
                inset:      0,
                background: "linear-gradient(to right, #05101f 0%, transparent 30%)",
                display:    "flex",
              }}
            />
          </div>
        )}
      </div>
    ),
    { ...size }
  );
}
