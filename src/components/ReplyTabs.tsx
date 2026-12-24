import Link from "next/link";

/** 「返す」の中の切り替え（相談／ワーク） */
export function ReplyTabs({ on, pending, works }: { on: "queue" | "works"; pending: number; works: number }) {
  const tabs = [
    { key: "queue", href: "/s/queue", label: "相談", count: pending },
    { key: "works", href: "/s/works", label: "ワーク", count: works },
  ];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">返す</h1>
      <nav className="grid max-w-md grid-cols-2 rounded-full bg-brand-50 p-1 text-center text-sm font-bold">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            aria-current={on === t.key ? "page" : undefined}
            className={`rounded-full py-2.5 ${on === t.key ? "bg-fill text-on-fill" : "text-brand-700"}`}
          >
            {t.label}
            <span className="ml-2">{t.count}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
