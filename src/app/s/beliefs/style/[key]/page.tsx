import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { callName, sceneOf } from "@/lib/replyStyle";
import { BackHead } from "@/components/BackHead";
import { SceneForm } from "./SceneForm";

export default async function ScenePage({ params }: PageProps<"/s/beliefs/style/[key]">) {
  const me = await requireSalonUser("SUPPORTER");
  const { key } = await params;
  const scene = sceneOf(key);
  if (!scene && !/^own-[\w-]{1,40}$/.test(key)) notFound();
  const [salon, row] = await Promise.all([
    prisma.salon.findUniqueOrThrow({ where: { id: me.salonId }, select: { howToCall: true } }),
    prisma.replyScene.findUnique({ where: { salonId_key: { salonId: me.salonId, key } } }),
  ]);
  return (
    <div className="max-w-xl space-y-4">
      <BackHead href="/s/beliefs/style" title={scene?.title ?? (row ? "場面を直す" : "ほかの場面を足す")} />
      <SceneForm sceneKey={key} saved={row !== null} initial={{ title: row?.title ?? "", choice: row?.choice ?? "", note: row?.note ?? "" }} call={callName(salon.howToCall, "さくら")} />
    </div>
  );
}
