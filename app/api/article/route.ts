import { NextResponse } from "next/server";
import { extractArticleContent } from "@/lib/rss";
import { isFetchableUrlStrict, rateLimit, clientIp } from "@/lib/security";

export const dynamic = "force-dynamic";
export const maxDuration = 15;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const url = searchParams.get("url");

  if (!url) {
    return NextResponse.json({ error: "URL required" }, { status: 400 });
  }

  // Light rate limit — this endpoint makes an outbound fetch (and a DNS lookup
  // for the SSRF check below) on every call, so throttle before any of that.
  if (!rateLimit(`article:${clientIp(request)}`, 30, 60 * 1000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  // SSRF guard — only fetch public http(s) URLs. The strict variant also
  // resolves DNS so attacker-controlled hostnames can't point at private IPs.
  if (!(await isFetchableUrlStrict(url))) {
    return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
  }

  const article = await extractArticleContent(url);
  return NextResponse.json(article);
}
