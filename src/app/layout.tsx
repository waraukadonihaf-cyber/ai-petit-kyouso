import type { Metadata } from "next";
import "./globals.css";
import { devSwitchEnabled } from "@/lib/devSwitch";

export const metadata: Metadata = {
  title: "AIプチ教祖（仮）",
  description: "先生の考え方で、いつでも相談できる場所",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-stone-50 text-stone-900">
        {process.env.APP_ENV_LABEL && (
          <div className="bg-amber-400 px-3 py-1 text-center text-xs font-bold text-amber-950">
            {process.env.APP_ENV_LABEL}（ここでの操作は本番には影響しません）
            {devSwitchEnabled() && (
              <a href="/dev/switch" className="ml-3 underline">
                アカウントを切り替える
              </a>
            )}
          </div>
        )}
        {children}
      </body>
    </html>
  );
}
