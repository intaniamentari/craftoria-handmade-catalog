import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The default corner covers the mobile "Galeri" tab.
  devIndicators: { position: "top-right" },
  turbopack: {
    // The parent folder has its own lockfile, which Next.js would otherwise pick as the root.
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
