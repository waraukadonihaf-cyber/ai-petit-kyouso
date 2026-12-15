"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto w-full max-w-md space-y-4 p-6">
      <h1 className="text-lg font-bold">操作できませんでした</h1>
      <p className="text-sm text-stone-600">
        運営が「見るだけ」で表示しているときは、送信や保存はできません。それ以外の場合は、少し時間をおいてもう一度お試しください。
      </p>
      <div className="flex gap-2">
        <button onClick={reset} className="btn-secondary">
          もう一度
        </button>
        <Link href="/" className="btn-primary">
          はじめの画面へ
        </Link>
      </div>
    </main>
  );
}
