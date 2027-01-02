import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The star is about 20 images on every page. Kept on the device, they are asked for once instead of on each visit.
  // New artwork needs new file names, or people keep seeing the old one for up to a month.
  headers: async () => [
    { source: "/star/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=31536000" }] },
  ],
  turbopack: {
    rules: {
      // Only the global sheet uses Tailwind. Run on every file, the loader would strip the scoping of CSS modules.
      "globals.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
