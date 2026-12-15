import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AIプチ教祖（仮）",
  description: "先生の考え方で、いつでも相談できる場所",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-stone-50 text-stone-900">{children}</body>
    </html>
  );
}
