import type { NextConfig } from "next";

// Validate environment variables at build/dev start (src/env.ts).
import "./src/env";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The default corner covers the bottom navigation.
  devIndicators: { position: "top-right" },
  // A backup file is sent to a server action.
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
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
