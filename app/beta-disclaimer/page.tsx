import type { Metadata } from "next";
import Link from "next/link";
import { APP_NAME, APP_VERSION, CONTACT_EMAIL } from "@/lib/brand";

export const metadata: Metadata = { title: "Beta Disclaimer" };

export default function BetaDisclaimerPage() {
  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)]">
      <div className="max-w-2xl mx-auto px-6 py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)] transition-colors mb-8"
        >
          ← Back to {APP_NAME}
        </Link>

        <div className="flex items-center gap-3 mb-1">
          <h1 className="text-3xl font-semibold tracking-tight">Beta Disclaimer</h1>
          <span className="px-2 py-0.5 text-[10px] font-bold tracking-widest rounded bg-amber-500/10 text-amber-500 border border-amber-500/25 uppercase">
            v{APP_VERSION}
          </span>
        </div>
        <p className="text-sm text-[var(--color-muted)] mb-10">Last updated June 1, 2026</p>

        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 mb-8">
          <p className="font-semibold text-amber-500 mb-1">You are using a beta product.</p>
          <p className="text-sm text-[var(--color-muted)]">
            {APP_NAME} v{APP_VERSION} is an early public release. It is functional but unfinished. Features
            will change, break, and improve as development continues.
          </p>
        </div>

        <div className="space-y-8 text-[var(--color-muted)] leading-relaxed text-sm">

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">What "Beta" Means</h2>
            <ul className="space-y-2 list-disc list-inside">
              <li>The service may contain bugs, incomplete features, or unexpected behaviour</li>
              <li>The UI and feature set are subject to significant change without notice</li>
              <li>Saved data (custom lists, bookmarks) may be lost or reset during major updates</li>
              <li>Availability is best-effort — no uptime SLA is provided</li>
              <li>Support is provided by a single developer on a best-effort basis</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">No Warranty</h2>
            <p>
              This software is provided <strong className="text-[var(--color-text)]">"as is"</strong> without
              warranty of any kind. Use of this beta product is entirely at your own risk. See the full{" "}
              <Link href="/terms" className="text-[var(--color-accent)] hover:underline underline-offset-2">
                Terms of Service
              </Link>{" "}
              for the complete disclaimer and limitation of liability.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">Roadmap</h2>
            <p>
              Planned improvements include full account features, saved reading lists, email digests,
              improved breaking news detection, and mobile apps. Your feedback directly shapes priorities.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">Send Feedback</h2>
            <p>
              Bug reports and feedback are genuinely valued — they're the fastest way to make {APP_NAME} better.
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(APP_NAME + " Beta Feedback")}`}
              className="inline-block mt-2 text-[var(--color-accent)] hover:underline underline-offset-2"
            >
              {CONTACT_EMAIL}
            </a>
          </section>

        </div>
      </div>
    </div>
  );
}
