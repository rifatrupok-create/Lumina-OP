import type { Metadata } from "next";
import Link from "next/link";
import { APP_NAME, APP_VERSION, CONTACT_EMAIL, KOFI_URL, PAYPAL_URL } from "@/lib/brand";

export const metadata: Metadata = { title: "About" };

// Resources this app gratefully builds on.
const OPEN_SOURCE = [
  { name: "Next.js",       by: "Vercel",                url: "https://nextjs.org" },
  { name: "React",         by: "Meta & contributors",   url: "https://react.dev" },
  { name: "Prisma",        by: "Prisma",                url: "https://www.prisma.io" },
  { name: "Tailwind CSS",  by: "Tailwind Labs",         url: "https://tailwindcss.com" },
  { name: "Lucide",        by: "Lucide contributors",   url: "https://lucide.dev" },
  { name: "rss-parser",    by: "Bobby Brennan",         url: "https://github.com/rbren/rss-parser" },
  { name: "Cheerio",       by: "Cheerio contributors",  url: "https://cheerio.js.org" },
  { name: "Sonner",        by: "Emil Kowalski",         url: "https://sonner.emilkowal.ski" },
  { name: "Inter typeface",by: "Rasmus Andersson",      url: "https://rsms.me/inter/" },
];

const INFRA = [
  { name: "PostgreSQL", by: "The PostgreSQL Global Development Group", url: "https://www.postgresql.org" },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)]">
      <div className="max-w-2xl mx-auto px-6 py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)] transition-colors mb-8"
        >
          ← Back to {APP_NAME}
        </Link>

        <h1 className="text-3xl font-semibold tracking-tight mb-1">About {APP_NAME}</h1>
        <p className="text-sm text-[var(--color-muted)] mb-10">
          Version {APP_VERSION}
        </p>

        <div className="space-y-8 text-[var(--color-muted)] leading-relaxed">

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-2">What is {APP_NAME}?</h2>
            <p>
              {APP_NAME} is a <strong className="text-[var(--color-text)]">real-time news aggregator</strong> —
              an open-source platform for running your own personal, social-feed-style news reader
              powered by RSS sources you choose.
            </p>
            <p className="mt-3">
              Our goal is simple: give you a calm, high-signal window into world events — free of algorithmic
              manipulation, engagement bait, or advertising noise.
            </p>
          </section>

          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
            <p className="text-sm font-semibold text-[var(--color-text)] mb-1">
              We do not host any content.
            </p>
            <p className="text-sm">
              Every article, headline, and thumbnail displayed on {APP_NAME} is fetched in real-time from
              publicly available RSS feeds operated by the original publishers. {APP_NAME} is a viewer and
              aggregator only — we create nothing and retain no copy of any article.
            </p>
          </div>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-2">Sources</h2>
            <p>
              This instance reads the RSS feeds its operator has configured. {APP_NAME} ships with no
              sources of its own — each deployment curates its own list. You can suggest a source to
              this instance&apos;s operator using the{" "}
              <strong className="text-[var(--color-text)]">Submit Source</strong> button on the homepage.
            </p>
          </section>

          {/* Acknowledgements */}
          <section id="acknowledgements" className="scroll-mt-8">
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-2">Acknowledgements</h2>
            <p className="mb-4">
              {APP_NAME} stands on the shoulders of an enormous amount of generous work. We are grateful to
              everyone whose projects, services, and journalism make this possible.
            </p>

            <p className="text-sm font-semibold text-[var(--color-text)] mb-2">The journalists & publishers</p>
            <p className="text-sm mb-5">
              First and most importantly — every newsroom, wire service, and independent publisher whose
              public RSS feeds power this feed, including the BBC, Reuters, the Associated Press, Al Jazeera,
              The Guardian, NPR, Deutsche Welle, France 24, and hundreds more. The journalism is entirely
              theirs; {APP_NAME} simply points you to it and sends you onward to read it at the source.
            </p>

            <p className="text-sm font-semibold text-[var(--color-text)] mb-2">Open-source software</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-5">
              {OPEN_SOURCE.map(({ name, by, url }) => (
                <a
                  key={name}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] hover:border-[var(--color-accent)]/40 transition-colors"
                >
                  <span className="text-sm font-medium text-[var(--color-text)]">{name}</span>
                  <span className="text-[11px] text-[var(--color-muted)]">{by}</span>
                </a>
              ))}
            </div>

            <p className="text-sm font-semibold text-[var(--color-text)] mb-2">Infrastructure</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-5">
              {INFRA.map(({ name, by, url }) => (
                <a
                  key={name}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] hover:border-[var(--color-accent)]/40 transition-colors"
                >
                  <span className="text-sm font-medium text-[var(--color-text)]">{name}</span>
                  <span className="text-[11px] text-[var(--color-muted)]">{by}</span>
                </a>
              ))}
            </div>

            <p className="text-xs text-[var(--color-muted)]">
              All trademarks and content belong to their respective owners. Listing here is gratitude, not
              endorsement or affiliation.
            </p>
          </section>

          {/* Support section — only shown when donation URLs are configured */}
          {(KOFI_URL || PAYPAL_URL) && (
            <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
              <h2 className="text-base font-semibold text-[var(--color-text)] mb-2">Support this project</h2>
              <p className="text-sm mb-4">
                {APP_NAME} is <strong className="text-[var(--color-text)]">free, ad-free, and account-free</strong> — and
                always will be. It&apos;s built and maintained by a single independent developer in their spare time.
                If you find it useful and want to help keep the servers running, a voluntary tip is genuinely
                appreciated — but never expected.
              </p>
              <div className="flex flex-wrap gap-3">
                {KOFI_URL && (
                  <a
                    href={KOFI_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-sm font-medium text-[var(--color-text)] hover:border-[var(--color-accent)]/50 hover:text-[var(--color-accent)] transition-colors"
                  >
                    ☕ Buy me a coffee on Ko-fi
                  </a>
                )}
                {PAYPAL_URL && (
                  <a
                    href={PAYPAL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-sm font-medium text-[var(--color-text)] hover:border-[var(--color-accent)]/50 hover:text-[var(--color-accent)] transition-colors"
                  >
                    💙 Tip via PayPal
                  </a>
                )}
              </div>
              <p className="text-[11px] text-[var(--color-muted)] mt-3">
                Completely optional · no account required · processed securely by Ko-fi / PayPal
              </p>
            </section>
          )}

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-2">Contact</h2>
            <p>
              For feedback, bug reports, content concerns, or partnership inquiries:
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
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
