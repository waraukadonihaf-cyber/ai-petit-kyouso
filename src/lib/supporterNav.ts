import type { IconName } from "@/components/Icons";
import { prisma } from "./db";

export type MenuEntry = { href: string; label: string; icon: IconName; heading?: string; note?: string };

/** 下のメニュー（スマホ）に入らない画面。使い道ごとに分ける */
const MENU: MenuEntry[] = [
  { href: "/s/ideas", label: "先生の考え方", icon: "book", heading: "相談者に見せるもの", note: "動画・文章・資料。相談者の「考え方」に出ます" },
  { href: "/look", label: "相談者の画面を見る", icon: "eye", note: "見本の人の画面で、見え方を確かめます" },
  { href: "/s/profile", label: "紹介ページ・写真", icon: "people" },
  { href: "/s/invites", label: "招待リンク", icon: "link" },
  { href: "/s/beliefs", label: "分身に教える考え方", icon: "chat", heading: "分身のこと", note: "相談者には見えません" },
  { href: "/s/logs", label: "承認の記録", icon: "file" },
  { href: "/s/notify", label: "スマホへの通知", icon: "bell", heading: "設定" },
  { href: "/s/account", label: "自分のID・パスワード", icon: "shield" },
];

/** 先生のメニュー。まだ返していないものの数つき */
export async function supporterNav(salonId: string) {
  const [pending, works] = await Promise.all([
    prisma.holdItem.count({ where: { salonId, status: "PENDING" } }),
    prisma.workEntry.count({ where: { salonId, reply: "" } }),
  ]);
  return {
    pending,
    works,
    menu: MENU,
    items: [
      { href: "/s", label: "ホーム", icon: "home" as const },
      { href: "/s/queue", label: "返す", icon: "chat" as const, badge: pending + works, also: ["/s/works"] },
      { href: "/s/clients", label: "相談者", icon: "people" as const },
      { href: "/s/events", label: "予定", icon: "calendar" as const },
      ...MENU,
    ],
  };
}
