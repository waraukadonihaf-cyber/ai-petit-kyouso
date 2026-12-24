import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { InitialFace } from "@/components/InitialFace";
import { LinkForm } from "@/components/LinkForm";
import { PanelButton } from "@/components/SidePanel";
import { createSalon, updateSalonFlags } from "../actions";

export default async function AdminSalonsPage() {
  await requireRole("OPS");
  const salons = await prisma.salon.findMany({
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { users: { where: { role: "CLIENT" } } } } },
  });
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">サロン</h1>
        <PanelButton label="＋ 新しいサロン" title="新しいサロン（先生）を作る" buttonClass="btn-primary px-4">
          <LinkForm action={createSalon} submitLabel="作って、先生のログインリンクを出す">
            <Field name="salonName" label="サロン名" required placeholder="はるか先生のサロン" />
            <Field name="supporterName" label="返信元として見せる名前" required placeholder="はるか先生" />
            <Field name="personName" label="先生ご本人の名前（任意）" placeholder="山田はるか" />
          </LinkForm>
        </PanelButton>
      </div>
      {salons.length === 0 && <p className="card text-sm text-gray-600">まだサロンがありません。</p>}
      {salons.map((s) => (
        <details key={s.id} className="group card p-0">
          <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
            <InitialFace name={s.supporterName} big />
            <div className="min-w-0 flex-1">
              <p className="font-bold">{s.name}</p>
              <p className="text-xs text-gray-600">
                {s.supporterName}・相談者 {s._count.users}人
              </p>
            </div>
            <span className="hidden text-xs text-gray-600 md:block">{s.phase1HoldAll ? "返事は全部、先生が確認" : "一部の返事は自動"}</span>
            <span className="btn-secondary px-4">
              <span className="group-open:hidden">設定</span>
              <span className="hidden group-open:inline">閉じる</span>
            </span>
          </summary>
          <form action={updateSalonFlags} className="space-y-4 border-t border-gray-200 p-4 md:p-5">
            <input type="hidden" name="salonId" value={s.id} />
            <div className="grid gap-3 md:grid-cols-2">
              <Field name="name" label="サロン名" defaultValue={s.name} />
              <Field name="supporterName" label="返信元として見せる名前" defaultValue={s.supporterName} />
            </div>
            <Switch
              name="phase1HoldAll"
              on={s.phase1HoldAll}
              label="返事は全部、先生が確認してから送る"
              note="オフにすると、先生が「自動で送る」にした考え方だけ、自動で返事をします。"
            />
            <Switch name="showAiNote" on={s.showAiNote} label="相談者に「AIの補助あり」と表示する" />
            <div className="text-right">
              <button className="btn-primary">保存する</button>
            </div>
          </form>
        </details>
      ))}
    </>
  );
}

function Field({ label, ...input }: { label: string } & React.ComponentProps<"input">) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input {...input} className="input" />
    </label>
  );
}

function Switch({ name, on, label, note }: { name: string; on: boolean; label: string; note?: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-4">
      <span className="flex-1 text-sm">
        <span className="font-bold">{label}</span>
        {note && <span className="block text-xs text-gray-600">{note}</span>}
      </span>
      <input
        type="checkbox"
        role="switch"
        name={name}
        defaultChecked={on}
        className="relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full bg-gray-300 transition before:absolute before:left-1 before:top-1 before:h-5 before:w-5 before:rounded-full before:bg-white before:transition checked:bg-fill checked:before:translate-x-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
      />
    </label>
  );
}
