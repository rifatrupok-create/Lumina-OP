import type { Metadata } from "next";
import Link from "next/link";
import { APP_NAME, APP_VERSION, CONTACT_EMAIL } from "@/lib/brand";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)]">
      <div className="max-w-2xl mx-auto px-6 py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)] transition-colors mb-8"
        >
          ← Back to {APP_NAME}
        </Link>

        <h1 className="text-3xl font-semibold tracking-tight mb-1">Privacy Policy</h1>
        <p className="text-sm text-[var(--color-muted)] mb-10">
          Effective June 1, 2026 · {APP_NAME} v{APP_VERSION}
        </p>

        <div className="space-y-8 text-[var(--color-muted)] leading-relaxed text-sm">

          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
            <p className="text-[var(--color-text)] font-semibold mb-1">The short version</p>
            <p>
              {APP_NAME} is a read-only news aggregator. We fetch public RSS feeds and display them.
              We do not sell your data, track you across the web, or show you ads.
            </p>
          </div>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">1. What We Collect</h2>
            <p className="mb-3">
              In beta, most features work without an account. When you use account features, we may collect:
            </p>
            <ul className="space-y-1.5 list-disc list-inside text-[var(--color-muted)]">
              <li>Email address and display name (account creation only)</li>
              <li>Hashed password — we never store plaintext passwords</li>
              <li>Custom lists and bookmarks you create</li>
              <li>RSS feed URLs you submit via "Submit Source"</li>
            </ul>
            <p className="mt-3">
              We also collect standard server logs (IP address, request path, timestamp) for security and debugging.
              These are not linked to your account and are purged periodically.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">2. How We Use It</h2>
            <ul className="space-y-1.5 list-disc list-inside">
              <li>Authenticate you and restore your saved lists/bookmarks</li>
              <li>Review submitted RSS sources for quality and policy compliance</li>
              <li>Protect the Service against abuse (e.g. rate limiting)</li>
              <li>Improve the service (aggregated, anonymised usage patterns only)</li>
            </ul>
            <p className="mt-3">We do not use your data for advertising or sell it to any third party.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">3. Cookies & Local Storage</h2>
            <p>
              We use a single session cookie for authentication. Your feed preferences ("My Sources", dark/light
              mode) are stored in your browser's <code className="text-[var(--color-text)] text-xs">localStorage</code> only —
              they never leave your device.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">4. Third-Party Content</h2>
            <p>
              {APP_NAME} displays article thumbnails and text excerpts fetched from third-party RSS feeds.
              Those publishers have their own privacy policies. When you click an article link you leave
              {" "}{APP_NAME} and the publisher's policy applies.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">5. Children's Privacy</h2>
            <p>
              {APP_NAME} is not directed to children under 13, and we do not knowingly collect personal
              information from them. If you believe a child has provided us personal information, contact
              us and we will delete it.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">6. Data Retention & Deletion</h2>
            <p>
              You may request full deletion of your account and associated data at any time by emailing{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-[var(--color-accent)] hover:underline underline-offset-2">
                {CONTACT_EMAIL}
              </a>{" "}
              with the subject line <strong className="text-[var(--color-text)]">Account Deletion Request</strong>.
              We will process your request within 14 days.
            </p>
            <p className="mt-2">
              During the beta period, data may be reset as part of database migrations. We will announce
              this in advance where possible.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">7. Changes to This Policy</h2>
            <p>
              We will update this policy as the product evolves. The effective date at the top of this page
              will reflect the latest revision.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">8. Contact</h2>
            <p>
              Privacy questions or requests:{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-[var(--color-accent)] hover:underline underline-offset-2">
                {CONTACT_EMAIL}
              </a>
            </p>
          </section>

        </div>
      </div>
    </div>
  );
}
