import type { NextConfig } from "next";

// 認証つきの画面ばかりなので、すべてリクエストごとに描画する（cacheComponents は使わない）
const nextConfig: NextConfig = {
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
