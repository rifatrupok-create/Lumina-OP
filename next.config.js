/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false, // don't advertise Next.js version
  images: {
    // Allow article thumbnails from any HTTPS publisher domain. (http dropped to
    // avoid mixed-content; these are only consulted if next/image is ever used —
    // current code renders plain <img>, so this is a forward-looking guard.)
    remotePatterns: [
      { protocol: "https", hostname: "**" },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Force HTTPS for two years once a browser has seen the site over TLS.
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          // Defense-in-depth CSP: blocks externally-injected scripts/objects while
          // still allowing Next.js inline runtime scripts and article images from
          // any HTTPS publisher. 'unsafe-eval' is required by the dev bundler only,
          // but keeping it here avoids a dev/prod config split.
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' https: data: blob:",
              "font-src 'self' data:",
              "connect-src 'self'",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'self'",
            ].join("; "),
          },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
