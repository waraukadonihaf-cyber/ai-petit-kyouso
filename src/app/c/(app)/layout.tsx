import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const me = await requireSalonUser("CLIENT");
  const salon = await prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } });
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col">
      <header className="flex items-center justify-between border-b border-stone-200 bg-white px-4 py-3">
        <Link href="/c" className="font-bold">
          {salon.name}
        </Link>
        <nav className="flex gap-3 text-sm">
          <Link href="/c">ホーム</Link>
          <Link href="/c/chat">相談</Link>
          <Link href="/account">設定</Link>
        </nav>
      </header>
      <div className="flex flex-1 flex-col p-4">{children}</div>
    </div>
  );
}
