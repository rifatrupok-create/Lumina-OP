import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [homepageSetting, contentSetting] = await Promise.all([
      prisma.systemSetting.findUnique({ where: { key: "homepage_feed" } }),
      prisma.systemSetting.findUnique({ where: { key: "lastRefreshedAt" } }),
    ]);

    let homepageCacheGeneratedAt: string | null = null;
    if (homepageSetting?.value) {
      try {
        homepageCacheGeneratedAt = JSON.parse(homepageSetting.value).generatedAt ?? null;
      } catch {
        homepageCacheGeneratedAt = null;
      }
    }

    return NextResponse.json({
      homepageCacheGeneratedAt,
      lastContentUpdateFromSources: contentSetting?.value || null,
      serverTime: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json({ error: "Failed to get status" }, { status: 500 });
  }
}
