import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

initOpenNextCloudflareForDev();

const nextConfig: NextConfig = {
  transpilePackages: ["@zyvan/types"],
  images: {
    unoptimized: true,
  },
  async rewrites() {
    const docsOrigin = (process.env.DOCS_ORIGIN || "http://localhost:3001").replace(/\/+$/, "");
    return [
      {
        source: "/docs",
        destination: `${docsOrigin}/docs`,
      },
      {
        source: "/docs/:path*",
        destination: `${docsOrigin}/docs/:path*`,
      },
    ];
  },
};

export default nextConfig;
