import type { NextConfig } from "next";

// 認証つきの画面ばかりなので、すべてリクエストごとに描画する（cacheComponents は使わない）
const nextConfig: NextConfig = {
  // 前にあった「記録帳」のページ
  redirects: async () =>
    ["/c", "/look"].map((base) => ({ source: `${base}/records/:path*`, destination: `${base}/chat/talks`, permanent: false })),
  // 通知を受け取る部品は、いつも新しいものを使ってもらう
  headers: async () => [
    {
      source: "/sw.js",
      headers: [
        { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
      ],
    },
  ],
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
