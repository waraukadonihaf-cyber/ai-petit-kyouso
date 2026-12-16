import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";

const NAV = [
  { href: "/c", label: "ホーム", icon: "⌂" },
  { href: "/c/chat", label: "相談", icon: "✉" },
  { href: "/c/records", label: "記録", icon: "✎" },
  { href: "/c/events", label: "会える", icon: "◎" },
];

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const me = await requireSalonUser("CLIENT");
  const salon = await prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } });
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col">
      <header className="flex items-center justify-between border-b border-stone-200 bg-white px-4 py-3">
        <Link href="/c" className="font-bold">
          {salon.name}
        </Link>
        <Link href="/account" className="text-sm text-stone-600">
          設定
        </Link>
      </header>
      <div className="flex flex-1 flex-col p-4 pb-24">{children}</div>
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-stone-200 bg-white">
        <div className="mx-auto grid max-w-lg grid-cols-4">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="flex flex-col items-center gap-0.5 py-2 text-xs text-stone-700 hover:bg-stone-50">
              <span aria-hidden className="text-lg leading-none">
                {n.icon}
              </span>
              {n.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
