import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isFetchableUrl, rateLimit, clientIp } from "@/lib/security";
import { validateFeedUrl } from "@/lib/rss";

export const dynamic = "force-dynamic";

const MAX = { name: 200, url: 2000, category: 100, notes: 1000 };

export async function POST(req: Request) {
  try {
    // Public submission — no login required. Rate limit: 5 per IP / 10 min.
    if (!rateLimit(`submit:${clientIp(req)}`, 5, 10 * 60 * 1000)) {
      return NextResponse.json(
        { error: "Too many submissions. Please try again later." },
        { status: 429 }
      );
    }

    let body: any;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const url = typeof body?.url === "string" ? body.url.trim() : "";
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const category = typeof body?.category === "string" ? body.category.trim() : "";
    const notes = typeof body?.notes === "string" ? body.notes.trim() : "";

    if (!url || !name) {
      return NextResponse.json({ error: "URL and Name are required" }, { status: 400 });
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

    const existing = await prisma.source.findUnique({ where: { url } });
    if (existing) {
      return NextResponse.json({ error: "This RSS feed already exists." }, { status: 400 });
    }

    // SSRF-hardened validation (fetches text ourselves, re-checks redirects + DNS).
    if (!(await validateFeedUrl(url))) {
      return NextResponse.json(
        { error: "Could not validate the RSS feed. Please check the URL." },
        { status: 400 }
      );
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
  } catch (error: any) {
    console.error("RSS submission error:", error?.message);
    return NextResponse.json({ error: "Something went wrong. Please try again later." }, { status: 500 });
  }
}
