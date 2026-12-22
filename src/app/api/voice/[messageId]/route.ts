import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { parseRange } from "@/lib/voice";

/** 音声の再生。届いた相談者本人と、同じサロンの先生だけが聞ける */
export async function GET(req: Request, ctx: RouteContext<"/api/voice/[messageId]">) {
  const { messageId } = await ctx.params;
  const me = await currentUser();
  if (!me) return new Response("ログインしてください", { status: 401 });
  const allowed =
    me.role === "CLIENT" ? { clientId: me.id } : me.role === "SUPPORTER" && me.salonId ? { salonId: me.salonId } : null;
  const clip = allowed && (await prisma.voiceClip.findFirst({ where: { messageId, message: allowed } }));
  if (!clip) return new Response("見つかりません", { status: 404 });

  const size = clip.data.length;
  const headers = {
    "Content-Type": clip.mimeType,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  const range = parseRange(req.headers.get("range"), size);
  if (range === "invalid") return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  if (!range) return new Response(clip.data, { headers });
  return new Response(clip.data.subarray(range.start, range.end + 1), {
    status: 206,
    headers: { ...headers, "Content-Range": `bytes ${range.start}-${range.end}/${size}` },
  });
}
