import { currentUser } from "@/lib/auth";
import { chatStamp } from "@/lib/chatStamp";

/** 開いたままのチャットが、新しいメッセージが来たかを確かめる */
export async function GET() {
  const me = await currentUser();
  if (!me?.salonId || me.role === "OPS") return Response.json({ error: "ログインしてください" }, { status: 401 });
  return Response.json({ stamp: await chatStamp(me) }, { headers: { "Cache-Control": "no-store" } });
}
