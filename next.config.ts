import type { NextConfig } from "next";

const storage = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  images: {
    qualities: [75, 85],
    remotePatterns: storage?.startsWith("https://")
      ? [new URL(storage + "/storage/v1/object/public/product-media/*")]
      : [],
    maximumRedirects: 0,
    maximumResponseBody: 50 * 1024 * 1024,
  },
  cacheComponents: true,
  partialPrefetching: true,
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
