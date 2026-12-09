import path from "node:path";

const voiceHost = (
  process.env.VOICE_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://voice-api.rgeeb.com"
).replace(/\/+$/, "");

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.resolve("."),
  compress: true,
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "recharts",
      "date-fns",
      "@ahmedashrafgaber2018/ui",
    ],
  },
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/(icons|fonts)/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/(sw.js|manifest.json)",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
    ];
  },
  async rewrites() {
    // Proxy /api/* to voice-api.rgeeb.com (same-origin avoids CORS in dev & Dokploy).
    // Local Next.js route handlers (/api/health) take precedence over rewrites.
    return [{ source: "/api/:path*", destination: `${voiceHost}/api/:path*` }];
  },
};

export default nextConfig;
