/**
 * Central brand / identity configuration.
 *
 * Lumina is the open-source framework — these defaults define its identity. A
 * specific deployment overrides them at build time via NEXT_PUBLIC_* env vars
 * (e.g. set NEXT_PUBLIC_APP_NAME="My News" for your instance). Because they're
 * NEXT_PUBLIC_, the resolved values are inlined into both the server and client
 * bundles, so this single module is safe to import from anywhere.
 *
 * To run your own branded instance, set these in your host's environment:
 *   NEXT_PUBLIC_APP_NAME, NEXT_PUBLIC_APP_URL,
 *   NEXT_PUBLIC_CONTACT_EMAIL, NEXT_PUBLIC_COPYRIGHT_HOLDER
 * Nothing here is required — the framework runs as "Lumina" out of the box.
 */

/** Display name shown throughout the UI, metadata, and legal pages. */
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME?.trim() || "Lumina";

/** Public version label. */
export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION?.trim() || "1.0.0";

/** Canonical public URL, used for metadata/OpenGraph. */
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";

/** Contact email surfaced on the contact/legal pages. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "you@example.com";

/** Legal/copyright holder. Defaults to the app name for the unbranded framework. */
export const COPYRIGHT_HOLDER =
  process.env.NEXT_PUBLIC_COPYRIGHT_HOLDER?.trim() || APP_NAME;

/**
 * Optional voluntary donation links — shown in the footer and About page.
 * Leave unset (empty) to hide the Support section entirely.
 * Each deployment sets its own or leaves them blank.
 */
export const KOFI_URL    = process.env.NEXT_PUBLIC_KOFI_URL?.trim()    || "";
export const PAYPAL_URL  = process.env.NEXT_PUBLIC_PAYPAL_URL?.trim()  || "";
