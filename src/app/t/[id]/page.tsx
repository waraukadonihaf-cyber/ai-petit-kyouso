import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { DEFAULT_WORD, EVENT_KINDS, fmtEventDate } from "@/lib/platform";
import { Icon } from "@/components/Icons";
import { SalonFace } from "@/components/SalonFace";
import { TalkLink } from "@/components/TalkLink";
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
  // 「載せない」にしているサロンは、紹介ページも出さない。そのサロンの先生だけは、載せる前に確かめられる
  const preview = user?.role === "SUPPORTER" && user.salonId === id;
  if (!salon || (!salon.isPublic && !preview)) notFound();
  const member = user?.role === "CLIENT" && user.salonId === salon.id;

  return (
    <div className="flex flex-1 flex-col">
      {!salon.isPublic && (
        <p className="bg-[#0c1626] px-4 py-3 text-center text-xs leading-relaxed text-white sm:text-sm">まだトップページに載せていません。このページは、先生だけに見えています。</p>
      )}
      <div className="mx-auto w-full max-w-5xl md:grid md:grid-cols-2 md:gap-10 md:px-5 md:py-10">
        <div className="relative">
          <SalonFace salon={salon} className="aspect-square w-full md:rounded-3xl" textClass="text-[11rem]" />
          <Link href="/" aria-label="トップページへもどる" className="absolute left-4 top-4 rounded-full bg-white p-2.5 shadow">
            <Icon name="back" />
          </Link>
        </div>
        <div className="relative -mt-7 rounded-t-3xl bg-canvas px-5 pb-12 pt-7 md:mt-0 md:px-0 md:pt-4">
          {salon.category && <span className="badge bg-brand-100 px-3 py-1 text-brand-800">{salon.category}</span>}
          <h1 className="mt-3 headline text-4xl">{salon.supporterName}</h1>
          <p className="mt-1 text-sm text-gray-600">
            {salon.name}・参加者 {salon._count.users}人
          </p>
          {salon.catchphrase && <p className="phrase mt-5 headline text-xl leading-relaxed">{salon.catchphrase}</p>}
          {salon.intro && <p className="mt-4 whitespace-pre-wrap text-sm leading-loose text-gray-700">{salon.intro}</p>}
          {member ? (
            <TalkLink href="/c/chat" className="mt-6" />
          ) : (
            <div className="mt-6 rounded-card bg-white p-6 text-sm leading-relaxed">
              <p className="font-bold">参加するには</p>
              <p>いまはテスト中のため招待制です。{salon.supporterName}から届いた招待リンクを開くと参加できます。</p>
            </div>
          )}
          <div className="bg-mesh-cool mt-6 rounded-card p-6">
            <p className="text-[13px] font-medium">今日のことば</p>
            <p className="phrase mt-1 headline text-xl leading-relaxed">{salon.dailyWord || DEFAULT_WORD}</p>
          </div>
        </div>
      </div>

      <WhatYouGet />

      {salon.events.length > 0 && (
        <section className="mx-auto w-full max-w-5xl px-5 py-14">
          <h2 className="mb-4 headline text-2xl">これからの予定</h2>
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
