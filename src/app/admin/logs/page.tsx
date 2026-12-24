import { requireRole } from "@/lib/auth";

export default async function AdminLogsPage() {
  await requireRole("OPS");
  return (
    <>
      <h1 className="text-2xl font-bold">承認の記録</h1>
      <section className="card space-y-4 md:p-6">
        <p className="text-sm text-gray-700">先生が返事をどう確認して送ったかの記録です。全サロンの分を、Excelで開ける形で保存できます。</p>
        <a href="/api/export/approval-logs" className="btn-primary">
          CSVをダウンロード
        </a>
      </section>
    </>
  );
}
