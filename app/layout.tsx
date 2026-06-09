import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { Footer } from "@/components/Footer";
import { APP_NAME, APP_URL, APP_VERSION } from "@/lib/brand";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700"],
});

// viewport-fit=cover enables env(safe-area-inset-*) for iPhone notch / home bar
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Absolute URL for the generated OG image (1200 × 630)
const OG_IMAGE_URL = `${APP_URL}/opengraph-image`;

export const metadata: Metadata = {
  title: {
    default: `${APP_NAME} — World News Feed`,
    template: `%s · ${APP_NAME}`,
  },
  description:
    `${APP_NAME} curates the best news from 300+ reputable sources worldwide. Real-time RSS. Search, filter, infinite scroll. No ads. No algorithm. Just the news.`,
  keywords: [
    "news aggregator", "RSS reader", "world news", "breaking news",
    APP_NAME, "curated news", "headlines", "free news", "no ads",
  ],
  metadataBase: new URL(APP_URL),

  // ── Open Graph (Facebook, LinkedIn, WhatsApp, Slack, iMessage…) ──────────
  openGraph: {
    type:        "website",
    siteName:    APP_NAME,
    locale:      "en_US",
    title:       `${APP_NAME} — World News Feed`,
    description: `Curated news from 300+ reputable sources worldwide. Real-time RSS. No ads. No algorithm. No account.`,
    url:         APP_URL,
    images: [
      {
        url:    OG_IMAGE_URL,
        width:  1200,
        height: 630,
        alt:    `${APP_NAME} — World News Feed`,
        type:   "image/png",
      },
    ],
  },

  // ── Twitter / X ───────────────────────────────────────────────────────────
  // "summary_large_image" renders the full-width 2:1 card preview.
  // "summary" only renders a tiny 1:1 thumbnail — avoid it for the homepage.
  twitter: {
    card:        "summary_large_image",
    title:       `${APP_NAME} — World News Feed`,
    description: `Curated news from 300+ sources. No ads. No algorithm. No account.`,
    images:      [OG_IMAGE_URL],
  },

  icons: { icon: "/favicon.ico" },
  alternates: {
    canonical: APP_URL,
    types: {
      "application/rss+xml": [
        { url: `${APP_URL}/rss.xml`, title: `${APP_NAME} RSS Feed` },
      ],
    },
  },
  other: {
    "app-version": APP_VERSION,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        {/* Apply the saved theme + reading preferences before first paint */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
(function() {
  try {
    // Theme
    if (localStorage.getItem('theme') === 'dark') {
      document.documentElement.classList.add('dark');
    }

    // Reading preferences (font + size)
    const raw = localStorage.getItem('lumina_reading_prefs');
    if (raw) {
      const p = JSON.parse(raw);
      const size = typeof p.fontSize === 'number' ? p.fontSize : 1;
      const fonts = {
        system: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        inter: 'var(--font-inter), system-ui, sans-serif',
        serif: 'Georgia, "Times New Roman", serif',
        mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace'
      };
      const family = fonts[p.fontFamily] || fonts.system;
      document.documentElement.style.setProperty('--user-font-family', family);
      document.documentElement.style.setProperty('--user-font-size', (15 * size) + 'px');
      document.documentElement.style.setProperty('--user-line-height', size > 1.1 ? '1.55' : '1.65');
    }
  } catch (e) {}
})();
            `.trim(),
          }}
        />
      </head>
      <body className="bg-[var(--color-bg)] text-[var(--color-text)] antialiased font-sans transition-colors duration-200">
        {children}
        <Footer />
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
