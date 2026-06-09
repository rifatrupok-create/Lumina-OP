import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isFetchableUrl, rateLimit, clientIp } from "@/lib/security";
import { validateFeedUrl } from "@/lib/rss";

export const dynamic = "force-dynamic";

const MAX = { name: 200, url: 2000, category: 100, notes: 1000 };

export async function POST(request: Request) {
  try {
    // Rate limit: 5 submissions per IP per 10 minutes.
    if (!rateLimit(`submit:${clientIp(request)}`, 5, 10 * 60 * 1000)) {
      return NextResponse.json(
        { error: "Too many submissions. Please try again later." },
        { status: 429 }
      );
    }

    let body: any;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const url = typeof body?.url === "string" ? body.url.trim() : "";
    const category = typeof body?.category === "string" ? body.category.trim() : "";
    const notes = typeof body?.notes === "string" ? body.notes.trim() : "";

    if (!name || !url) {
      return NextResponse.json({ error: "Name and URL are required" }, { status: 400 });
    }
    if (
      name.length > MAX.name ||
      url.length > MAX.url ||
      category.length > MAX.category ||
      notes.length > MAX.notes
    ) {
      return NextResponse.json({ error: "One or more fields are too long." }, { status: 400 });
    }
    if (!isFetchableUrl(url)) {
      return NextResponse.json({ error: "Please provide a valid public feed URL." }, { status: 400 });
    }

    // Basic duplicate check in approved sources
    const existing = await prisma.source.findUnique({ where: { url } });
    if (existing) {
      return NextResponse.json({ error: "This feed already exists in our system." }, { status: 400 });
    }

    // Validate it's a real RSS feed — uses an SSRF-hardened fetch (no parser.parseURL,
    // which would follow redirects to internal targets unchecked).
    if (!(await validateFeedUrl(url))) {
      return NextResponse.json({ error: "Invalid or unreachable RSS feed." }, { status: 400 });
    }

    await prisma.pendingSource.create({
      data: {
        name,
        url,
        category: category || "World News",
        notes: notes || null,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Thank you! Your submission has been received and will be reviewed.",
    });
  } catch (error) {
    console.error("RSS Submission Error:", error);
    return NextResponse.json({ error: "Something went wrong. Please try again later." }, { status: 500 });
  }
}
