import { createHash } from "crypto";

/**
 * Generates a stable, URL-safe slug for a story.
 *
 * Format: `<title-slug>-<8-char-url-hash>`
 *
 * - Same URL always produces the same slug (deterministic).
 * - Title part is human-readable in the URL.
 * - URL hash suffix guarantees uniqueness even when titles collide.
 *
 * Example: "ukraine-ceasefire-talks-resume-a3f4b2c1"
 */
export function generateStorySlug(title: string, url: string): string {
  const titlePart = title
    .toLowerCase()
    .replace(/['''""`]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 55);

  const urlHash = createHash("sha256").update(url).digest("hex").slice(0, 8);
  return `${titlePart}-${urlHash}`;
}
