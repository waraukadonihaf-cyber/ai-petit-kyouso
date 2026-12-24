import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { BottomNav, type NavItem } from "@/components/BottomNav";

const NAV: NavItem[] = [
  { href: "/c", label: "ホーム", icon: "home" },
  { href: "/c/chat", label: "相談", icon: "chat" },
  { href: "/c/ideas", label: "考え方", icon: "file" },
  { href: "/c/records", label: "記録", icon: "book" },
  { href: "/c/events", label: "会える", icon: "calendar" },
];

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const me = await requireSalonUser("CLIENT");
  const salon = await prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } });
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col">
      <header className="flex items-center justify-between px-5 py-4">
        <Link href="/c" className="font-medium">
          {salon.name}
        </Link>
        <Link href="/c/account" className="text-sm">
          設定
        </Link>
      </header>
      <div className="flex flex-1 flex-col px-5 pb-32">{children}</div>
      <BottomNav items={NAV} floating />
    </div>
  );
}
