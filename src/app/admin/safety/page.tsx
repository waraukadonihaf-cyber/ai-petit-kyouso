import { requireRole } from "@/lib/auth";
import { getSafety } from "@/lib/safety";
import { saveSafety } from "../actions";

export default async function AdminSafetyPage() {
  await requireRole("OPS");
  const safety = await getSafety();
  return (
    <>
      <div>
        <h1 className="text-2xl font-bold">安全設定</h1>
        <p className="mt-1 text-sm text-gray-600">すべてのサロンに共通です。先生は変えられません。</p>
      </div>
      <form action={saveSafety} className="card space-y-5 md:p-6">
        <div>
          <label htmlFor="keywords" className="font-bold">要注意の言葉（1行に1つ）</label>
          <p className="mb-2 text-sm text-gray-600">相談にこの言葉が入っていると、AIより先に「要注意」と判断して、運営に通知します。「助けて」は、「助けてくれた」「助けてもらった」、「殺す」は、「感情を押し殺す」「息を殺す」のような言い方では反応しません。</p>
          <textarea id="keywords" name="keywords" rows={9} defaultValue={safety.keywords.join("\n")} className="input" />
        </div>
        <div>
          <label htmlFor="helpMessage" className="font-bold">相談者に表示する案内文</label>
          <p className="mb-2 text-sm text-gray-600">要注意の相談が届いたとき、相談者にすぐ表示します。</p>
          <textarea id="helpMessage" name="helpMessage" rows={6} defaultValue={safety.helpMessage} className="input" />
        </div>
        <div className="text-right">
          <button className="btn-primary">保存する</button>
        </div>
      </form>
    </>
  );
}
