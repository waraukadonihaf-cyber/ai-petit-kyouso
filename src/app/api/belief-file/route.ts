import { currentUser } from "@/lib/auth";
import { aiEnabled } from "@/lib/ai";
import { claudeFindBeliefs } from "@/lib/ai/teach";
import { UploadError, readUpload } from "@/lib/upload";

/** 先生の資料から、分身に教える考え方の候補を返す。資料も候補も保存しない（先生が選んだものだけを、あとで登録する） */
export async function POST(req: Request) {
  const me = await currentUser();
  if (me?.role !== "SUPPORTER" || !me.salonId) return Response.json({ error: "ログインしてください" }, { status: 401 });
  if (!aiEnabled()) return Response.json({ error: "資料を読むには、本物のAIをつなぐ必要があります。" }, { status: 503 });
  try {
    const { file } = await readUpload(req);
    const found = await claudeFindBeliefs([file]);
    return Response.json({ found: found ?? [] });
  } catch (err) {
    if (err instanceof UploadError) return Response.json({ error: err.message }, { status: 400 });
    console.error("[belief-file]", err);
    return Response.json({ error: "資料を読めませんでした。ページ数の少ないPDFや、はっきり写った写真でお試しください。" }, { status: 502 });
  }
}
