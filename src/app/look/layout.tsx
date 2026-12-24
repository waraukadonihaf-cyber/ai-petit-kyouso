import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { LOOK_BASE } from "@/lib/clientBase";
import { ClientFrame } from "@/components/client/ClientFrame";

/** 先生が、見本の人として相談者の画面を見る。相談者の画面と同じ部品を使う */
export default async function LookLayout({ children }: LayoutProps<"/look">) {
  const me = await requireSalonUser("SUPPORTER");
  const salon = await prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } });
  return (
    <>
      <div className="sticky top-0 z-20 flex items-center justify-between gap-3 bg-[#0c1626] px-4 py-2 text-white">
        <p className="text-xs leading-snug sm:text-sm">
          見本の人の画面です
          <span className="block text-[11px] text-white/75">送信や申し込みはできません</span>
        </p>
        <Link href="/s/ideas" className="btn h-10 rounded-md bg-[#4aa3ff] px-4 text-[#0c1626] hover:bg-[#74b9ff]">
          先生の画面にもどる
        </Link>
      </div>
      <div className="relative isolate flex flex-1 flex-col">
        <ClientFrame base={LOOK_BASE} salonName={salon.name}>
          {children}
        </ClientFrame>
      </div>
    </>
  );
}
