"use client";

import Link from "next/link";
import { APP_NAME, APP_VERSION, CONTACT_EMAIL, COPYRIGHT_HOLDER, KOFI_URL, PAYPAL_URL } from "@/lib/brand";

const YEAR = new Date().getFullYear();

export function Footer() {
  return (
    <footer id="site-footer" className="border-t border-[var(--color-border)] bg-[var(--color-card)] mt-16 text-sm text-[var(--color-muted)]">
      <div className="max-w-5xl mx-auto px-6 py-10">
        <div className="flex flex-col md:flex-row justify-between gap-8">

          {/* Brand */}
          <div className="space-y-2 max-w-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-base text-[var(--color-text)] tracking-tight">{APP_NAME}</span>
              <span className="px-1.5 py-0.5 text-[9px] font-bold tracking-widest rounded bg-[var(--color-accent)]/10 text-[var(--color-accent)] border border-[var(--color-accent)]/25 uppercase">
                Beta
              </span>
            </div>
            <p className="text-xs leading-relaxed">
              A calm, curated feed from reputable sources worldwide. We do not host any content — all articles are fetched live from publisher RSS feeds.
            </p>
            <p className="text-[11px] text-[var(--color-muted)]/70">
              Version {APP_VERSION}
            </p>
          </div>

          {/* Links */}
          <div className="flex gap-10 text-xs">
            <div className="space-y-2.5">
              <p className="font-semibold text-[var(--color-text)] uppercase tracking-widest text-[10px]">Product</p>
              <Link href="/about"            className="block hover:text-[var(--color-text)] transition-colors">About</Link>
              <Link href="/beta-disclaimer"  className="block hover:text-[var(--color-text)] transition-colors">Beta Disclaimer</Link>
              <Link href="/contact"          className="block hover:text-[var(--color-text)] transition-colors">Contact</Link>
            </div>
            <div className="space-y-2.5">
              <p className="font-semibold text-[var(--color-text)] uppercase tracking-widest text-[10px]">Legal</p>
              <Link href="/privacy"          className="block hover:text-[var(--color-text)] transition-colors">Privacy Policy</Link>
              <Link href="/terms"            className="block hover:text-[var(--color-text)] transition-colors">Terms of Service</Link>
              <Link href="/copyright"        className="block hover:text-[var(--color-text)] transition-colors">Copyright</Link>
            </div>

            {/* Support column — only rendered when donation URLs are configured */}
            {(KOFI_URL || PAYPAL_URL) && (
              <div className="space-y-2.5">
                <p className="font-semibold text-[var(--color-text)] uppercase tracking-widest text-[10px]">Support</p>
                <p className="text-[10px] leading-relaxed max-w-[120px]">
                  Free forever. A tip keeps the servers on ☕
                </p>
                {KOFI_URL && (
                  <a
                    href={KOFI_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 hover:text-[var(--color-text)] transition-colors"
                  >
                    ☕ Ko-fi
                  </a>
                )}
                {PAYPAL_URL && (
                  <a
                    href={PAYPAL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 hover:text-[var(--color-text)] transition-colors"
                  >
                    💙 PayPal
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-8 pt-6 border-t border-[var(--color-border)] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-[11px]">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <span>© {YEAR} {COPYRIGHT_HOLDER}. All rights reserved.</span>
            <span className="hidden sm:inline text-[var(--color-border)]">·</span>
            <span>
              <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-[var(--color-text)] transition-colors underline underline-offset-2">
                {CONTACT_EMAIL}
              </a>
            </span>
          </div>
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex items-center gap-1.5 hover:text-[var(--color-text)] transition-colors group"
            aria-label="Back to top"
          >
            <span className="group-hover:-translate-y-0.5 transition-transform inline-block">↑</span>
            Back to top
          </button>
        </div>
      </div>
    </footer>
  );
}
