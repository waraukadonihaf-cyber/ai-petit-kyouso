import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSalonUser } from "@/lib/auth";
import { DEFAULT_PREFS } from "@/lib/notifyRules";
import { pushKey } from "@/lib/push";
import { Icon } from "@/components/Icons";
import { NotifyPanel } from "./NotifyPanel";

export default async function NotifyPage() {
  const me = await requireSalonUser("SUPPORTER");
  const [key, setting] = await Promise.all([pushKey(), prisma.notifySetting.findUnique({ where: { userId: me.id } })]);
  const { caution, direct, consult, event, work, quietNight } = setting ?? DEFAULT_PREFS;
  return (
    <div className="max-w-xl space-y-5">
      <h1>
        <Link href="/s/news" className="inline-flex items-center gap-2 text-xl font-bold">
          <Icon name="back" />
          スマホへの通知
        </Link>
      </h1>
      <NotifyPanel publicKey={key.publicKey} initial={{ caution, direct, consult, event, work, quietNight }} />
    </div>
  );
}
