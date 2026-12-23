import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";

/** 先生の写真。トップページに載せているサロンはだれでも、載せていないサロンはそのサロンの人だけが見られる */
export async function GET(_req: Request, ctx: RouteContext<"/api/photo/[salonId]">) {
  const { salonId } = await ctx.params;
  const photo = await prisma.salonPhoto.findUnique({ where: { salonId }, include: { salon: { select: { isPublic: true } } } });
  const allowed = photo && (photo.salon.isPublic || (await currentUser())?.salonId === salonId);
  if (!allowed) return new Response("見つかりません", { status: 404 });
  return new Response(photo.data, {
    headers: {
      "Content-Type": photo.mimeType,
      "Cache-Control": "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
