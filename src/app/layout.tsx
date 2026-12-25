import type { Metadata } from "next";
import "@fontsource-variable/noto-sans-jp";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/zen-old-mincho/500.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "AIプチ教祖（仮）",
  description: "今日の気持ちを話すと、先生が目を通した返事が届く場所",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" data-scroll-behavior="smooth" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-canvas text-gray-900">
        {process.env.APP_ENV_LABEL && (
          <div className="bg-amber-400 px-3 py-1 text-center text-xs font-bold text-amber-950">
            {process.env.APP_ENV_LABEL}（ここでの操作は本番には影響しません）
          </div>
        )}
        {children}
      </body>
    </html>
  );
}
