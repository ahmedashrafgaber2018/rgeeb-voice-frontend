import path from "node:path";

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.resolve("."),
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
