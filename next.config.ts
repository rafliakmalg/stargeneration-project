import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  output: "standalone",
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        as: "*.css",
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
  // Dev server jalan di Docker dengan folder dari Windows; perubahan file tidak
  // terdeteksi tanpa polling, jadi server harus di-restart setiap kali kode diubah.
  watchOptions: {
    pollIntervalMs: 2500,
  },
};

export default nextConfig;
