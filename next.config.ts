import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentUpgrade: "security",
  },
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  // Cache Components / PPR are not fully supported on Cloudflare Workers yet.
  // Keep the app deployable; restore when OpenNext Cloudflare support lands.
  // cacheComponents: true,
  // partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

import('@opennextjs/cloudflare').then(m => m.initOpenNextCloudflareForDev());
