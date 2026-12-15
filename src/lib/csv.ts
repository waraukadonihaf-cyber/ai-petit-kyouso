import type { ApprovalLog, HoldItem, Message, Salon, User } from "@prisma/client";
import { choiceLabel, reasonLabel } from "./labels";

type Row = ApprovalLog & {
  actor: User;
  salon: Salon;
  holdItem: HoldItem & { client: User; message: Message };
};

function cell(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function jst(d: Date): string {
  return new Date(d.getTime() + 9 * 3600 * 1000).toISOString().replace("T", " ").slice(0, 19);
}

/** 承認ログのCSV（Excelでそのまま開けるようにBOM付きUTF-8） */
export function approvalLogsCsv(rows: Row[]): string {
  const header = [
    "日時(JST)",
    "サロン",
    "相談者",
    "対応者",
    "保留理由",
    "行動の重さ",
    "使った考え方",
    "選択",
    "理由（一言）",
    "相談",
    "分身の下書き",
    "送った文",
    "所要時間(秒)",
    "AI",
  ];
  const lines = rows.map((r) =>
    [
      jst(r.createdAt),
      r.salon.name,
      r.holdItem.client.name,
      r.actor.name,
      reasonLabel[r.reason],
      `L${r.level}`,
      r.beliefsUsed.join(" / "),
      choiceLabel[r.choice],
      r.note,
      r.holdItem.message.body,
      r.originalDraft,
      r.sentText,
      r.durationSec ?? "",
      r.holdItem.aiMode,
    ]
      .map(cell)
      .join(","),
  );
  return "﻿" + [header.map(cell).join(","), ...lines].join("\r\n") + "\r\n";
}
