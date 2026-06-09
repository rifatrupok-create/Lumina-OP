import type { Metadata } from "next";
import Link from "next/link";
import { APP_NAME, APP_VERSION, CONTACT_EMAIL } from "@/lib/brand";

export const metadata: Metadata = { title: "Refund Policy" };

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)]">
      <div className="max-w-2xl mx-auto px-6 py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)] transition-colors mb-8"
        >
          ← Back to {APP_NAME}
        </Link>

        <h1 className="text-3xl font-semibold tracking-tight mb-1">Refund Policy</h1>
        <p className="text-sm text-[var(--color-muted)] mb-10">
          Effective June 1, 2026 · {APP_NAME} v{APP_VERSION}
        </p>

        <div className="space-y-8 text-[var(--color-muted)] leading-relaxed text-sm">

          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
            <p className="text-[var(--color-text)] font-semibold mb-1">Nothing to refund</p>
            <p>
              {APP_NAME} is <strong className="text-[var(--color-text)]">completely free</strong> — no
              accounts, no subscriptions, no payments of any kind. Because there is nothing to pay,
              there is nothing to refund.
            </p>
          </div>

          <section>
            <p>
              We have no plans to charge for {APP_NAME} or to introduce user accounts. If that ever
              changes, this page will be updated well in advance and no one will be charged without
              explicitly opting in.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">Contact</h2>
            <p>
              Questions:{" "}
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
