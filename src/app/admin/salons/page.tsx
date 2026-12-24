import { baseUrl, requireRole } from "@/lib/auth";
import { adminSalons } from "@/lib/adminSalons";
import { LinkForm } from "@/components/LinkForm";
import { PanelButton } from "@/components/SidePanel";
import { createSalon } from "../actions";
import { Field } from "./Field";
import { SalonList } from "./SalonList";

export default async function AdminSalonsPage({ searchParams }: PageProps<"/admin/salons">) {
  await requireRole("OPS");
  const { open } = await searchParams;
  const salons = await adminSalons();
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
      {salons.length === 0 ? (
        <p className="card text-sm text-gray-600">まだサロンがありません。</p>
      ) : (
        <SalonList key={String(open)} salons={salons} initialOpen={typeof open === "string" ? open : null} queueUrl={`${baseUrl()}/s/queue`} />
      )}
    </>
  );
}
