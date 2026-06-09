import { PrismaClient } from '@prisma/client';
import { ALL_SOURCES } from '../lib/sources-expanded';

const prisma = new PrismaClient();

/**
 * Syncs the source catalog (lib/sources-expanded.ts) into the database.
 * Run after every edit to your source list: `npx prisma db seed`
 *
 * Removing an entry from the catalog does NOT delete already-fetched
 * articles — those persist in the Article table.
 */
async function main() {
  if (ALL_SOURCES.length === 0) {
    console.log(
      'No sources defined yet. Add your RSS feeds to lib/sources-expanded.ts, then re-run `npx prisma db seed`.'
    );
    return;
  }

  console.log(`Seeding ${ALL_SOURCES.length} sources...`);

  for (const source of ALL_SOURCES) {
    await prisma.source.upsert({
      where: { url: source.url },
      update: {
        name: source.name,
        feedName: source.feedName,
        category: source.category,
        enabled: source.enabled,
      },
      create: {
        id: source.id,
        name: source.name,
        feedName: source.feedName,
        url: source.url,
        category: source.category,
        enabled: source.enabled,
      },
    });
  }

  console.log('Sources seeded successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
