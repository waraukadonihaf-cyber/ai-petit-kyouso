import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { personaOf } from "@/lib/persona";
import { BackHead } from "@/components/BackHead";
import { Row, RowList, RowMark } from "@/components/RowList";
import { PersonaText } from "../persona/PersonaText";

/** 分身にいま入っているもの。書く・直すは、それぞれ1つ奥の画面でする */
export default async function InsidePage({ searchParams }: PageProps<"/s/beliefs/inside">) {
  const me = await requireSalonUser("SUPPORTER");
  const { saved } = await searchParams;
  const [salon, scenes, beliefs] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.replyScene.findMany({ where: { salonId: me.salonId }, orderBy: { createdAt: "asc" } }),
    prisma.belief.findMany({ where: { salonId: me.salonId, active: true }, orderBy: { createdAt: "asc" }, select: { id: true, title: true, categoryId: true } }),
  ]);
  const persona = personaOf(salon, scenes);
  const always = beliefs.filter((b) => !b.categoryId);
  const byCase = beliefs.length - always.length;

  return (
    <div className="max-w-xl space-y-7">
      <BackHead href="/s/beliefs" title="分身の中身" />
      {saved === "persona" && (
        <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
          人格を保存しました。次の相談から使います。
        </p>
      )}
      <section>
        <Head title="人格" href="/s/beliefs/persona" action={persona ? "直す" : "決める"} />
        <div className="rounded-2xl bg-brand-50 p-4 text-[15px] leading-[1.9]">
          {persona ? <PersonaText text={persona} /> : <p className="phrase text-gray-600">まだ決めていません。分身は、先生が直した返事に合わせて話します。</p>}
        </div>
      </section>
      <section>
        <Head title="考え方" href="/s/beliefs/list" action={beliefs.length ? "足す・直す" : "書く"} />
        <p className="mb-2 text-sm text-gray-600">どんな相談でも、大事にすること</p>
        <div className="rounded-2xl bg-brand-50 px-4 py-2">
          {always.length ? (
            <ul>
              {always.map((b) => (
                <li key={b.id} className="phrase break-words py-2.5 text-[17px] font-bold leading-snug">
                  {b.title}
                </li>
              ))}
            </ul>
          ) : (
            <p className="phrase py-2 text-[15px] leading-relaxed text-gray-600">まだありません。たとえば「言葉の奥にある、最初の気持ちを読み取る」のように、短い言葉で書けます。</p>
          )}
        </div>
      </section>
      <RowList>
        {byCase > 0 && <Row href="/s/beliefs/list" mark={<RowMark icon="book" />} title={`相談の種類ごとの考え方　${byCase}`} note="夫婦、仕事など、分類を付けたもの" />}
        <Row href="/s/beliefs/rules" mark={<RowMark icon="shield" />} title="分身が答えないこと" note="身の危険、病気や薬、離婚などの法律" />
      </RowList>
    </div>
  );
}

function Head({ title, href, action }: { title: string; href: string; action: string }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-lg font-bold">{title}</h2>
      <Link href={href} aria-label={`${title}を${action}`} className="inline-flex min-h-11 items-center pl-3 text-sm font-bold text-brand-700">
        {action}
      </Link>
    </div>
  );
}
