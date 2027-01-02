import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  devIndicators: { position: "bottom-right" }, // keep the dev badge off the side bar
  serverExternalPackages: ["@electric-sql/pglite"],
  // Signed-in users are sent on from /login to their dashboard.
  redirects: async () => [{ source: "/", destination: "/login", permanent: false }],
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
