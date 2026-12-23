import type { NextConfig } from "next";

/** GITHUB_PAGES=1 のときだけ、GitHub Pages用の静的ファイルを out/ に書き出す */
const forPages = process.env.GITHUB_PAGES === "1";

const nextConfig: NextConfig = {
  ...(forPages && { output: "export", basePath: "/shinjin-support", trailingSlash: true }),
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
