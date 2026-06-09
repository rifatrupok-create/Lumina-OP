/**
 * POST /api/like
 * Body: { url: string }
 *
 * Toggles a like for the given article URL, keyed by hashed client IP.
 * One like per article per IP address — enforced by the DB unique constraint.
 * The client IP is SHA-256 hashed before storage (no raw IPs kept).
 *
 * Returns: { liked: boolean; likeCount: number }
 */

import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import { rateLimit, clientIp } from "@/lib/security";

export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  if (!rateLimit(`like:${ip}`, 30, 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  let url: string;
  try {
    const body = await req.json();
    url = typeof body?.url === "string" ? body.url.slice(0, 2000).trim() : "";
    if (!url) throw new Error("missing url");
    // Validate it looks like a URL
    new URL(url);
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  // Hash the IP for privacy — we only store the hash
  const ipHash = createHash("sha256").update(ip).digest("hex");

  // Normalise the URL as the DB key (strip trailing slash, lowercase scheme+host)
  let normUrl: string;
  try {
    const u = new URL(url);
    normUrl = `${u.protocol}//${u.host}${u.pathname}${u.search}${u.hash}`.replace(/\/$/, "");
  } catch {
    normUrl = url;
  }

  try {
    // Check if this IP has already liked this article
    const existing = await prisma.articleLike.findUnique({
      where: { articleUrl_ipHash: { articleUrl: normUrl, ipHash } },
    });

    if (existing) {
      // Toggle off — remove the like and decrement count
      await prisma.$transaction([
        prisma.articleLike.delete({
          where: { articleUrl_ipHash: { articleUrl: normUrl, ipHash } },
        }),
        prisma.storySnapshot.updateMany({
          where: { url: normUrl },
          data: { likeCount: { decrement: 1 } },
        }),
      ]);

      const snapshot = await prisma.storySnapshot.findUnique({
        where: { url: normUrl },
        select: { likeCount: true },
      });

      return NextResponse.json({
        liked: false,
        likeCount: Math.max(0, snapshot?.likeCount ?? 0),
      });
    } else {
      // New like — insert and increment count
      await prisma.$transaction([
        prisma.articleLike.create({ data: { articleUrl: normUrl, ipHash } }),
        prisma.storySnapshot.updateMany({
          where: { url: normUrl },
          data: { likeCount: { increment: 1 } },
        }),
      ]);

      const snapshot = await prisma.storySnapshot.findUnique({
        where: { url: normUrl },
        select: { likeCount: true },
      });

      return NextResponse.json({
        liked: true,
        likeCount: snapshot?.likeCount ?? 1,
      });
    }
  } catch (err) {
    console.error("[Like API]", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
