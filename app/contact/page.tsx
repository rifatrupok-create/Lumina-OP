import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";
import { APP_NAME, APP_VERSION, CONTACT_EMAIL } from "@/lib/brand";

export const metadata: Metadata = { title: "Contact" };

const TOPIC_SUBJECTS = [
  { label: "Bug report",          subject: "Bug%20Report" },
  { label: "Source suggestion",   subject: "Source%20Suggestion" },
  { label: "Copyright concern",   subject: "Copyright%20Concern" },
  { label: "General feedback",    subject: "Feedback" },
  { label: "Partnership inquiry", subject: "Partnership" },
];

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)]">
      <div className="max-w-2xl mx-auto px-6 py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)] transition-colors mb-8"
        >
          ← Back to {APP_NAME}
        </Link>

        <h1 className="text-3xl font-semibold tracking-tight mb-1">Contact</h1>
        <p className="text-sm text-[var(--color-muted)] mb-10">
          {APP_NAME} v{APP_VERSION} · We aim to respond within 2–3 business days.
        </p>

        {/* Primary contact card */}
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-full bg-[var(--color-accent)]/10 flex items-center justify-center">
              <Mail className="w-4 h-4 text-[var(--color-accent)]" />
            </div>
            <div>
              <p className="font-semibold text-[var(--color-text)]">Email</p>
              <p className="text-xs text-[var(--color-muted)]">Best way to reach us</p>
            </div>
          </div>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="text-[var(--color-accent)] hover:underline underline-offset-2 text-sm font-medium"
          >
            {CONTACT_EMAIL}
          </a>
        </div>

        {/* Quick-link topics */}
        <p className="text-sm text-[var(--color-muted)] mb-4">Quick links — opens your email client with the subject pre-filled:</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-10">
          {TOPIC_SUBJECTS.map(({ label, subject }) => (
            <a
              key={label}
              href={`mailto:${CONTACT_EMAIL}?subject=${subject}`}
              className="flex items-center gap-2 px-4 py-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] text-sm hover:border-[var(--color-accent)]/40 hover:text-[var(--color-accent)] transition-colors"
            >
              <span className="text-[var(--color-accent)] text-xs">→</span>
              {label}
            </a>
          ))}
        </div>

        <div className="text-xs text-[var(--color-muted)] space-y-1 border-t border-[var(--color-border)] pt-6">
          <p>{APP_NAME} is operated by an independent developer. There is no phone support.</p>
          <p>
            For copyright takedown requests, please email with the subject line{" "}
            <strong className="text-[var(--color-text)]">Copyright Concern</strong> and include the URL of the article and the name of your publication.
          </p>
        </div>
      </div>
    </div>
  );
}
