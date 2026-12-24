"use client";

import { useActionState, useState } from "react";
import type { LinkResult } from "@/components/LinkForm";
import { Icon } from "@/components/Icons";
import { InitialFace } from "@/components/InitialFace";
import { SidePanel } from "@/components/SidePanel";
import { ROLE_LABEL } from "@/lib/roles";
import type { AdminPerson } from "@/lib/adminPeople";
import { issueLinkFor } from "../actions";

/** 「リンクを出す」ボタン。押すとその人のログインリンクを作り、送る文章といっしょに出す */
export function IssueLink({ person, onIssue }: { person: AdminPerson; onIssue?: () => void }) {
  const [closed, setClosed] = useState<LinkResult | null>(null); // 閉じた結果は、次に作るまで出さない
  const [state, action, pending] = useActionState(issueLinkFor, {});

  return (
    <form action={action} onSubmit={onIssue} className="shrink-0 text-right">
      <input type="hidden" name="userId" value={person.id} />
      <button disabled={pending} aria-label={`${person.name}さんのリンクを出す`} className={`${person.state === "none" ? "btn-primary" : "btn-secondary"} px-3.5 py-2 text-xs`}>
        {pending ? "作成中…" : "リンクを出す"}
      </button>
      {state.error && <p className="mt-1 text-xs text-red-700">{state.error}</p>}
      {state.link && state !== closed && (
        <SidePanel label="ログインリンク" onClose={() => setClosed(state)}>
          <LinkReady person={person} link={state.link} until={state.until ?? ""} />
        </SidePanel>
      )}
    </form>
  );
}

function LinkReady({ person, link, until }: { person: AdminPerson; link: string; until: string }) {
  const [copied, setCopied] = useState<"text" | "link" | "failed" | null>(null);
  const message = `${person.name}さん、こちらからログインして、${person.registered ? "新しいパスワード" : "ログインIDとパスワード"}を決めてください。`;

  async function copy(kind: "text" | "link") {
    try {
      await navigator.clipboard.writeText(kind === "text" ? `${message}\n${link}` : link);
      setCopied(kind);
    } catch {
      setCopied("failed");
    }
  }

  return (
    <div className="space-y-5 text-left">
      <div className="flex items-center gap-3 pr-10">
        <InitialFace name={person.name} big />
        <div className="min-w-0">
          <p className="text-lg font-bold">{person.name} さん</p>
          <p className="break-all text-xs text-gray-600">
            {[ROLE_LABEL[person.role], person.salonName, person.loginId && `ID：${person.loginId}`].filter(Boolean).join("・")}
          </p>
        </div>
      </div>
      <div>
        <h2 className="text-xl font-bold">ログインリンクができました</h2>
        <p className="mt-1 text-sm text-gray-600">{person.name}さん本人に、LINEなどで送ってください。</p>
      </div>
      <div className="rounded-xl bg-brand-50 p-4 text-sm leading-relaxed">
        {message}
        <p className="mt-1 break-all text-brand-700">{link}</p>
      </div>
      <div className="space-y-2" aria-live="polite">
        <button type="button" className="btn-primary w-full py-3.5 text-base" onClick={() => copy("text")}>
          {copied === "text" ? "コピーしました" : "文章ごとコピーする"}
        </button>
        <button type="button" className="btn w-full text-brand-700 hover:bg-brand-50" onClick={() => copy("link")}>
          {copied === "link" ? "コピーしました" : "リンクだけコピーする"}
        </button>
        {copied === "failed" && <p className="text-sm text-red-700">コピーできませんでした。上の文章を長押しして、コピーしてください。</p>}
      </div>
      <ul className="space-y-2 border-t border-gray-200 pt-4 text-sm text-gray-700">
        <li className="flex gap-2">
          <Icon name="shield" className="mt-0.5 h-4 w-4 text-red-700" />
          <strong>本人以外には送らないでください。</strong>
        </li>
        <li className="flex gap-2">
          <Icon name="calendar" className="mt-0.5 h-4 w-4 text-brand-700" />
          {until}まで使えます。このリンクは、閉じるともう表示されません。
        </li>
        <li className="flex gap-2">
          <Icon name="link" className="mt-0.5 h-4 w-4 text-brand-700" />
          まちがえたときは、ログイン管理の「出したリンク」で止められます。
        </li>
      </ul>
    </div>
  );
}
