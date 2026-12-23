import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { DEFAULT_WORD, EVENT_KINDS, fmtEventDate } from "@/lib/platform";
import { Icon } from "@/components/Icons";
import { SalonFace } from "@/components/SalonFace";
import { WhatYouGet } from "@/components/WhatYouGet";

export default async function SalonIntro({ params }: PageProps<"/t/[id]">) {
  const { id } = await params;
  const [user, salon] = await Promise.all([
    currentUser(),
    prisma.salon.findUnique({
      where: { id },
      include: {
        photo: { select: { updatedAt: true } },
        _count: { select: { users: { where: { role: "CLIENT" } } } },
        events: {
          where: { cancelledAt: null, startsAt: { gt: new Date() }, kind: "ROUNDTABLE" },
          orderBy: { startsAt: "asc" },
          take: 3,
        },
      },
    }),
  ]);
  // 「載せない」にしているサロンは、紹介ページも出さない（運営・先生が確認する場合は先生の画面から）
  if (!salon || !salon.isPublic) notFound();
  const member = user?.role === "CLIENT" && user.salonId === salon.id;

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-5xl md:grid md:grid-cols-2 md:gap-10 md:px-5 md:py-10">
        <div className="relative">
          <SalonFace salon={salon} className="aspect-square w-full md:rounded-3xl" textClass="text-[11rem]" />
          <Link href="/" aria-label="トップページへもどる" className="absolute left-4 top-4 rounded-full bg-white p-2.5 shadow">
            <Icon name="back" />
          </Link>
        </div>
        <div className="relative -mt-7 rounded-t-3xl bg-canvas px-5 pb-12 pt-7 md:mt-0 md:px-0 md:pt-4">
          {salon.category && <span className="badge bg-brand-100 px-3 py-1 text-brand-800">{salon.category}</span>}
          <h1 className="mt-3 font-serif text-4xl font-black">{salon.supporterName}</h1>
          <p className="mt-1 text-sm text-gray-600">
            {salon.name}・参加者 {salon._count.users}人
          </p>
          {salon.catchphrase && <p className="phrase mt-5 font-serif text-xl font-bold leading-relaxed">{salon.catchphrase}</p>}
          {salon.intro && <p className="mt-4 whitespace-pre-wrap text-sm leading-loose text-gray-700">{salon.intro}</p>}
          {member ? (
            <Link href="/c/chat" className="btn-primary mt-6 h-14 w-full text-base">
              今日の気持ちを話す
            </Link>
          ) : (
            <div className="mt-6 rounded-2xl bg-brand-100 p-4 text-sm leading-relaxed">
              <p className="font-bold">参加するには</p>
              <p>いまはテスト中のため招待制です。{salon.supporterName}から届いた招待リンクを開くと参加できます。</p>
            </div>
          )}
          <div className="mt-8 border-l-4 border-fill pl-4">
            <p className="text-xs font-bold text-brand-700">今日のことば</p>
            <p className="phrase mt-1 font-serif text-xl font-bold leading-relaxed">{salon.dailyWord || DEFAULT_WORD}</p>
          </div>
        </div>
      </div>

      <WhatYouGet />

      {salon.events.length > 0 && (
        <section className="mx-auto w-full max-w-5xl px-5 py-14">
          <h2 className="mb-4 font-serif text-2xl font-black">これからの予定</h2>
          <ul className="border-b border-gray-300">
            {salon.events.map((e) => (
              <li key={e.id} className="border-t border-gray-300 py-4">
                <p className="text-sm font-bold text-brand-700">{fmtEventDate(e.startsAt)}</p>
                <p className="font-bold">
                  {e.title}
                  <span className="ml-1 text-xs font-normal text-gray-600">（{EVENT_KINDS[e.kind]}）</span>
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
