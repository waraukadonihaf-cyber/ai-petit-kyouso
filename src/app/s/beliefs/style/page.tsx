import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { splitWords } from "@/lib/beliefText";
import { OWN_SCENE_MAX, SCENES, sceneSummary } from "@/lib/replyStyle";
import { BackHead } from "@/components/BackHead";
import { Icon } from "@/components/Icons";
import { StyleForm } from "./StyleForm";

export default async function StylePage({ searchParams }: PageProps<"/s/beliefs/style">) {
  const me = await requireSalonUser("SUPPORTER");
  const { saved } = await searchParams;
  const [salon, rows] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId } }),
    prisma.replyScene.findMany({ where: { salonId: me.salonId }, orderBy: { createdAt: "asc" } }),
  ]);
  const own = rows.filter((r) => r.key.startsWith("own-"));
  const { howToCall, tone, replyLength, emoji, sessionInviteText } = salon;
  return (
    <div className="space-y-4">
      <BackHead href="/s/beliefs" title="話し方" />
      {saved === "scene" && (
        <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
          場面の返し方を保存しました。
        </p>
      )}
      <StyleForm
        initial={{ howToCall, tone, replyLength, emoji, sessionInviteText, wordsUse: splitWords(salon.wordsUse), wordsAvoid: splitWords(salon.wordsAvoid) }}
        scenes={[...SCENES.map((s) => ({ key: s.key, title: s.title, summary: sceneSummary(rows.find((r) => r.key === s.key)) })), ...own.map((r) => ({ key: r.key, title: r.title, summary: sceneSummary(r) }))]}
        newScene={own.length < OWN_SCENE_MAX ? `own-${randomUUID()}` : null}
      >
        <div className="mt-3 flex items-start gap-3 rounded-xl bg-gray-100 p-4 text-sm leading-relaxed">
          <Icon name="shield" />
          <p className="phrase flex-1">身の危険・病気や薬・離婚などの法律は、ここの設定にかかわらず、分身だけでは答えません。</p>
        </div>
      </StyleForm>
    </div>
  );
}
