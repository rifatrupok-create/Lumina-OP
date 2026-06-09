import type { Metadata } from "next";
import Link from "next/link";
import { APP_NAME, APP_VERSION, CONTACT_EMAIL, COPYRIGHT_HOLDER } from "@/lib/brand";

export const metadata: Metadata = { title: "Copyright Notice" };

export default function CopyrightPage() {
  const year = new Date().getFullYear();
  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)]">
      <div className="max-w-2xl mx-auto px-6 py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)] transition-colors mb-8"
        >
          ← Back to {APP_NAME}
        </Link>

        <h1 className="text-3xl font-semibold tracking-tight mb-1">Copyright Notice</h1>
        <p className="text-sm text-[var(--color-muted)] mb-10">
          Effective June 1, 2026 · {APP_NAME} v{APP_VERSION}
        </p>

        <div className="space-y-8 text-[var(--color-muted)] leading-relaxed text-sm">

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">Third-Party Content</h2>
            <p>
              All news articles, headlines, images, and media displayed on {APP_NAME} are the exclusive property
              of their respective publishers and copyright holders. {APP_NAME} claims no ownership over any
              third-party content.
            </p>
            <p className="mt-3">
              {APP_NAME} operates as a passive RSS aggregator. We fetch and display only the content that
              publishers themselves have made available via public RSS feeds — the same mechanism used by
              every major news reader application (Google News, Apple News, Feedly, etc.).
            </p>
          </section>

          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
            <p className="font-semibold text-[var(--color-text)] mb-1">Copyright takedown requests</p>
            <p>
              If you represent a publisher and believe your copyrighted material is being displayed
              improperly, please contact us at{" "}
              <a
                href={`mailto:${CONTACT_EMAIL}?subject=Copyright%20Concern`}
                className="text-[var(--color-accent)] hover:underline underline-offset-2"
              >
                {CONTACT_EMAIL}
              </a>{" "}
              with the subject line <strong className="text-[var(--color-text)]">Copyright Concern</strong>.
              Include the article URL and your publication name. We will investigate and respond within 5 business days.
            </p>
            <p className="mt-2 text-xs">
              Note: The most effective remedy is to remove the content from your public RSS feed.
              {" "}{APP_NAME} re-fetches feeds on a rolling basis; removed items will disappear automatically.
            </p>
          </div>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">{APP_NAME} Software & Design</h2>
            <p>
              The {APP_NAME} software, user interface, design, logo, and original written content (excluding
              third-party news) are copyright © {year} {COPYRIGHT_HOLDER}. All rights reserved.
            </p>
            <p className="mt-3">
              Unauthorised reproduction of the {APP_NAME} platform, design system, or brand assets is prohibited.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">Open-Source Acknowledgements</h2>
            <p>
              {APP_NAME} is built on the work of the open-source community and would not exist without it.
              See the{" "}
              <Link href="/about#acknowledgements" className="text-[var(--color-accent)] hover:underline underline-offset-2">
                acknowledgements
              </Link>{" "}
              for the projects, services, and publishers we gratefully rely on.
            </p>
          </section>

        </div>
      </div>
    </div>
  );
}
