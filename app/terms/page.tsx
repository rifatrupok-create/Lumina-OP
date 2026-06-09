import type { Metadata } from "next";
import Link from "next/link";
import { APP_NAME, APP_VERSION, CONTACT_EMAIL, COPYRIGHT_HOLDER } from "@/lib/brand";

export const metadata: Metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)]">
      <div className="max-w-2xl mx-auto px-6 py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)] transition-colors mb-8"
        >
          ← Back to {APP_NAME}
        </Link>

        <h1 className="text-3xl font-semibold tracking-tight mb-1">Terms of Service</h1>
        <p className="text-sm text-[var(--color-muted)] mb-10">
          Effective June 1, 2026 · {APP_NAME} v{APP_VERSION}
        </p>

        <div className="space-y-8 text-[var(--color-muted)] leading-relaxed text-sm">

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">1. The Service</h2>
            <p>
              {APP_NAME} (<em>"the Service"</em>, <em>"we"</em>, <em>"us"</em>) is a news aggregation
              platform, operated by {COPYRIGHT_HOLDER}, that fetches and displays headlines, excerpts, and
              thumbnails from publicly available RSS feeds. {APP_NAME} does not host, store, produce, or
              editorially control any of the news content it displays. All such content remains the
              property of its original publisher. By accessing or using the Service you agree to be
              bound by these Terms of Service. If you do not agree, do not use the Service.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">2. Eligibility</h2>
            <p>
              You must be at least 13 years old (or the age of digital consent in your jurisdiction,
              if higher) to use the Service. By using {APP_NAME} you represent that you meet this
              requirement and that your use complies with all laws applicable to you.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">3. Beta Period</h2>
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
              <p>
                The Service is currently in <strong className="text-[var(--color-text)]">public beta</strong>.
                Features, performance, and policies may change without notice. Availability is not
                guaranteed, and we may pause, limit, or discontinue any feature at any time without
                liability. See the{" "}
                <Link href="/beta-disclaimer" className="text-[var(--color-accent)] hover:underline underline-offset-2">
                  Beta Disclaimer
                </Link>{" "}
                for details.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">4. Acceptable Use</h2>
            <p className="mb-3">By using {APP_NAME} you agree to:</p>
            <ul className="space-y-1.5 list-disc list-inside">
              <li>Use the Service only for lawful purposes;</li>
              <li>Not attempt to scrape, crawl, mirror, or republish the Service at scale;</li>
              <li>Not submit RSS feeds containing illegal, infringing, pornographic, hateful, or deliberately misleading content;</li>
              <li>Not attempt to circumvent rate limits, security controls, or abuse the refresh mechanism;</li>
              <li>Not introduce malware or attempt to disrupt, overload, or gain unauthorised access to the Service or its infrastructure;</li>
              <li>Take full responsibility for any custom RSS sources or other material you submit.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">5. User Submissions</h2>
            <p>
              When you submit an RSS feed URL or other material, you represent that you have the right
              to do so and that the submission does not violate any law or third-party right. You grant
              us a non-exclusive, worldwide, royalty-free licence to use, review, display, and process
              your submission for the purpose of operating and improving the Service. We may accept,
              reject, moderate, or remove any submission at our sole discretion and are under no
              obligation to display it.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">6. Third-Party Content & Links</h2>
            <p>
              The Service displays and links to content owned and operated by third parties. We do not
              endorse, and are not responsible for, the accuracy, legality, availability, or quality of
              any third-party content, feed, or website. When you follow an article link you leave
              {" "}{APP_NAME}, and that publisher's own terms and policies apply. Your dealings with any
              third party are solely between you and that third party.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">7. Intellectual Property</h2>
            <p>
              The {APP_NAME} name, logo, software, design, and original written content (excluding
              third-party news) are owned by {COPYRIGHT_HOLDER} and protected by applicable intellectual
              property laws. Except as permitted by these Terms, you may not copy, modify, distribute,
              or create derivative works of the Service without prior written permission. See the{" "}
              <Link href="/copyright" className="text-[var(--color-accent)] hover:underline underline-offset-2">
                Copyright Notice
              </Link>.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">8. Disclaimer of Warranties</h2>
            <p>
              The Service is provided <strong className="text-[var(--color-text)]">"as is"</strong> and{" "}
              <strong className="text-[var(--color-text)]">"as available"</strong>, without warranty of
              any kind, whether express, implied, or statutory, including but not limited to implied
              warranties of merchantability, fitness for a particular purpose, title, and
              non-infringement. We make no guarantee that the Service will be accurate, complete,
              secure, uninterrupted, timely, or error-free, or that any defects will be corrected. You
              use the Service, and rely on any content displayed, entirely at your own risk.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">9. Limitation of Liability</h2>
            <p className="mb-3">
              To the maximum extent permitted by applicable law, in no event shall {APP_NAME}, its operator
              ({COPYRIGHT_HOLDER}), or its contributors be liable for any indirect, incidental, special,
              consequential, exemplary, or punitive damages, or for any loss of profits, revenue, data,
              goodwill, or other intangible losses, arising out of or relating to your access to or use
              of (or inability to access or use) the Service or any third-party content — whether based
              on warranty, contract, tort (including negligence), statute, or any other legal theory,
              and even if we have been advised of the possibility of such damages.
            </p>
            <p>
              To the maximum extent permitted by applicable law, our total aggregate liability for all
              claims relating to the Service shall not exceed the greater of (a) the total amount you
              paid us to use the Service in the twelve (12) months preceding the event giving rise to
              the claim (which, for a free service, is CAD&nbsp;$0), or (b) CAD&nbsp;$50. Some
              jurisdictions do not allow the exclusion or limitation of certain warranties or damages,
              so some of the above limitations may not apply to you; in such cases our liability is
              limited to the smallest extent permitted by law.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">10. Indemnification</h2>
            <p>
              You agree to indemnify, defend, and hold harmless {APP_NAME} and its operator from and against
              any claims, liabilities, damages, losses, and expenses (including reasonable legal fees)
              arising out of or connected with: (a) your use or misuse of the Service; (b) any RSS
              source or material you submit; or (c) your violation of these Terms or of any applicable
              law or third-party right.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">11. Content Removal</h2>
            <p>
              If you are a publisher and believe your content is being displayed in a way that violates
              your rights, please contact us at{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-[var(--color-accent)] hover:underline underline-offset-2">
                {CONTACT_EMAIL}
              </a>{" "}
              and we will investigate promptly. See the{" "}
              <Link href="/copyright" className="text-[var(--color-accent)] hover:underline underline-offset-2">
                Copyright Notice
              </Link>{" "}
              for the takedown process.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">12. Changes to the Service & Terms</h2>
            <p>
              We may modify the Service or these Terms at any time. Material changes will be reflected by
              updating the effective date above. Your continued use of the Service after changes take
              effect constitutes acceptance of the revised Terms.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">13. Termination</h2>
            <p>
              We may suspend or terminate your access to the Service at any time, with or without notice,
              for any reason, including a breach of these Terms. The sections that by their nature should
              survive termination (including Intellectual Property, Disclaimer of Warranties, Limitation
              of Liability, Indemnification, and Governing Law) will continue to apply.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">14. Governing Law</h2>
            <p>
              These Terms are governed by the laws of the Province of Manitoba and the federal laws of
              Canada applicable therein, without regard to conflict-of-law principles. You agree to the
              exclusive jurisdiction of the courts located in Manitoba, Canada for any dispute arising
              out of or relating to these Terms or the Service.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">15. Severability</h2>
            <p>
              If any provision of these Terms is held to be invalid or unenforceable, that provision will
              be limited or removed to the minimum extent necessary, and the remaining provisions will
              remain in full force and effect.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-3">16. Contact</h2>
            <p>
              Questions about these Terms:{" "}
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
