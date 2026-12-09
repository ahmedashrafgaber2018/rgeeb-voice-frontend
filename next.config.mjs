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
  images: {
    unoptimized: true,
  },
  async rewrites() {
    // Proxy /api/* to voice-api.rgeeb.com (same-origin avoids CORS in dev & Dokploy).
    // Local Next.js route handlers (/api/health) take precedence over rewrites.
    return [{ source: "/api/:path*", destination: `${voiceHost}/api/:path*` }];
  },
};

export default nextConfig;
