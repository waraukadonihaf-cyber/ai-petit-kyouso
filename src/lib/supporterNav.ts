import { prisma } from "./db";

/** 先生のメニュー。まだ返していないものの数つき */
export async function supporterNav(salonId: string) {
  const [pending, works] = await Promise.all([
    prisma.holdItem.count({ where: { salonId, status: "PENDING" } }),
    prisma.workEntry.count({ where: { salonId, reply: "" } }),
  ]);
  return {
    pending,
    works,
    items: [
      { href: "/s", label: "ホーム" },
      { href: "/s/queue", label: "返す（確認待ち）", badge: pending },
      { href: "/s/works", label: "ワークの回答", badge: works },
      { href: "/s/clients", label: "相談者" },
      { href: "/s/events", label: "セッション・イベント" },
      { href: "/s/beliefs", label: "わたしの考え方" },
      { href: "/s/ideas", label: "相談者に見せる考え方" },
      { href: "/s/invites", label: "招待リンク" },
      { href: "/s/profile", label: "紹介ページ・写真" },
      { href: "/s/logs", label: "承認の記録" },
      { href: "/account", label: "ID・パスワード" },
    ],
  };
}
