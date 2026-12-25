"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { CopyButton } from "@/components/CopyButton";
import { Icon } from "@/components/Icons";
import { Chip } from "@/components/ListControls";
import { SidePanel } from "@/components/SidePanel";
import {
  INVITE_DAYS,
  INVITE_GROUPS,
  INVITE_SORTS,
  LABEL_MAX,
  MEMO_MAX,
  inviteMessage,
  inviteStatus,
  searchInvites,
  selectInvites,
  sortsFor,
  type Invite,
  type InviteGroup,
  type InviteSort,
} from "@/lib/invites";
import { createInvite, reissueInvite, revokeInvite, saveInvite, type InviteResult } from "./actions";

const TONE = { over: "text-red-700", soon: "text-amber-800", ok: "text-brand-700", quiet: "text-gray-600" };
const COLS = "lg:grid lg:grid-cols-[1.2fr_1.2fr_1.6fr_.7fr_7rem]";
const GROUPS = Object.keys(INVITE_GROUPS) as InviteGroup[];
const nameOf = (i: Pick<Invite, "label">) => i.label || "名前なし";

type Panel = { kind: "sort" } | { kind: "new" } | { kind: "one"; id: string } | { kind: "ready"; name: string; link: string; until: string; again: boolean };

/** 招待リンクの一覧。1人を押すと、メモを書いたり、リンクを出し直したりできる */
export function InviteList({ salonName, invites }: { salonName: string; invites: Invite[] }) {
  const [group, setGroup] = useState<InviteGroup>("waiting");
  const [picked, setPicked] = useState<InviteSort>("due");
  const [query, setQuery] = useState("");
  const [panel, setPanel] = useState<Panel | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const sorts = sortsFor(group);
  const sort = sorts.includes(picked) ? picked : "new";
  const found = searchInvites(invites, query);
  const shown = selectInvites(found, group, sort);
  const elsewhere = GROUPS.filter((g) => g !== group && found.some((i) => i.group === g));
  const one = panel?.kind === "one" ? invites.find((i) => i.id === panel.id) : undefined;

  const open = (next: Panel | null) => {
    setError("");
    setPanel(next);
  };
  // 作ったり出し直したりしたものは「まだ登録していない」に入る。閉じたときに見えるように、そこへ移す
  const issue = (name: string, again: boolean, make: () => Promise<InviteResult>) =>
    start(async () => {
      const made = await make();
      if ("error" in made) {
        setPanel(null);
        setError(made.error);
      } else {
        setGroup("waiting");
        if (!again) setQuery("");
        open({ kind: "ready", name, again, ...made });
      }
    });
  const reissue = (i: Invite) => issue(nameOf(i), true, () => reissueInvite(i.id));
  const finish = (work: () => Promise<void>) =>
    start(async () => {
      await work();
      open(null);
    });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">招待リンク</h1>
        <button type="button" className="btn-primary px-4" onClick={() => open({ kind: "new" })}>
          <Icon name="plus" className="h-4 w-4" />
          招待する
        </button>
      </div>
      {invites.length > 0 && (
        <input
          type="search"
          aria-label="名前・メモで探す"
          placeholder="名前・メモで探す"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="input lg:max-w-sm"
        />
      )}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1.5">
          {GROUPS.map((g) => (
            <Chip key={g} on={g === group} onClick={() => setGroup(g)}>
              {INVITE_GROUPS[g]} {found.filter((i) => i.group === g).length}
            </Chip>
          ))}
        </div>
        <button type="button" className="btn-soft w-full justify-between px-4 lg:hidden" onClick={() => open({ kind: "sort" })}>
          並べ替え：{INVITE_SORTS[sort]}
          <span aria-hidden className="text-xs">▼</span>
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

      {shown.length === 0 ? (
        <div className="card space-y-3 text-sm text-gray-600">
          <p>
            {invites.length === 0
              ? "まだありません。「招待する」から、相談者さん1人につき1つ作って、LINEやメールで送ってください。"
              : query.trim()
                ? `「${INVITE_GROUPS[group]}」の中には、見つかりませんでした。`
                : "いまはありません。"}
          </p>
          {query.trim() &&
            elsewhere.map((g) => (
              <button key={g} type="button" className="btn-soft mr-2 px-4" onClick={() => setGroup(g)}>
                「{INVITE_GROUPS[g]}」に{found.filter((i) => i.group === g).length}件あります
              </button>
            ))}
        </div>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className={`hidden gap-4 border-b border-gray-200 bg-gray-50 items-center px-4 py-2 text-xs font-bold text-gray-600 ${COLS}`}>
            <SortHead label="送る相手" first="name" second="nameBack" sort={sort} onSort={setPicked} />
            {group === "waiting" ? <SortHead label="期限" first="due" second="late" sort={sort} onSort={setPicked} /> : <span>状態</span>}
            <span>メモ（先生だけに見えます）</span>
            <SortHead label="作った日" first="new" second="old" sort={sort} onSort={setPicked} />
          </div>
          <ul className="divide-y divide-gray-100">
            {shown.map((i) => (
              <InviteRow key={i.id} invite={i} pending={pending} onOpen={() => open({ kind: "one", id: i.id })} onReissue={() => reissue(i)} />
            ))}
          </ul>
        </div>
      )}

      {panel?.kind === "sort" && (
        <SidePanel label="並べ替え" onClose={() => open(null)}>
          <h2 className="pr-10 text-xl font-bold">並べ替え</h2>
          <div className="divide-y divide-gray-100">
            {sorts.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={s === sort}
                className={`flex w-full items-center justify-between py-3.5 text-left ${s === sort ? "font-bold text-brand-700" : ""}`}
                onClick={() => {
                  setPicked(s);
                  open(null);
                }}
              >
                {INVITE_SORTS[s]}
                {s === sort && <Icon name="check" />}
              </button>
            ))}
          </div>
        </SidePanel>
      )}
      {panel && panel.kind !== "sort" && (panel.kind !== "one" || one) && (
        <SidePanel label="招待リンク" onClose={() => open(null)}>
          {panel.kind === "ready" ? (
            <Ready {...panel} salonName={salonName} />
          ) : panel.kind === "new" ? (
            <>
              <div>
                <h2 className="pr-10 text-xl font-bold">招待する</h2>
                <p className="mt-1 text-sm text-gray-600">相談者さん1人につき1つ作ります。開くと、名前・ログインID・パスワードを決めて登録できます。</p>
              </div>
              <Fields
                submitLabel="招待リンクを作る"
                pending={pending}
                onSubmit={(fd) => issue(String(fd.get("label") ?? "").trim() || "名前なし", false, () => createInvite(fd))}
              />
            </>
          ) : (
            one && (
              <>
                <OneHead invite={one} />
                <Fields key={one.id} invite={one} submitLabel="保存する" pending={pending} onSubmit={(fd) => finish(() => saveInvite(one.id, fd))} />
                {one.group === "done" ? (
                  one.client && (
                    <Link href={`/s/clients/${one.client.id}`} className="btn-soft w-full py-3">
                      {one.client.name}さんのページを見る
                    </Link>
                  )
                ) : (
                  <div className="space-y-2 border-t border-gray-200 pt-4 text-center">
                    <button type="button" className="btn-soft w-full py-3" disabled={pending} onClick={() => reissue(one)}>
                      <Icon name="link" className="h-4 w-4" />
                      リンクを出し直す
                    </button>
                    <p className="text-xs text-gray-600">新しい{INVITE_DAYS}日間のリンクになり、前のリンクは使えなくなります</p>
                    {one.group === "waiting" && one.daysLeft >= 0 && (
                      <button type="button" className="p-2 text-sm font-bold text-red-700 underline" disabled={pending} onClick={() => finish(() => revokeInvite(one.id))}>
                        このリンクを止める
                      </button>
                    )}
                  </div>
                )}
              </>
            )
          )}
        </SidePanel>
      )}
    </div>
  );
}

/** パソコンの表の見出し。押すと並び替わり、もう一度押すと逆の順になる */
function SortHead({ label, first, second, sort, onSort }: { label: string; first: InviteSort; second: InviteSort; sort: InviteSort; onSort: (s: InviteSort) => void }) {
  const next = sort === first ? second : first;
  const on = sort === first || sort === second;
  const down = sort === "nameBack" || sort === "late" || sort === "new"; // 大きいもの・新しいものが上
  return (
    <button
      type="button"
      title={`${INVITE_SORTS[next]}に並べ替える`}
      aria-label={`${label}：${INVITE_SORTS[next]}に並べ替える`}
      onClick={() => onSort(next)}
      className={`-ml-3 flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 ${on ? "border-brand-600 bg-brand-100 text-brand-700" : "border-gray-300 bg-white text-gray-700 hover:border-brand-600 hover:text-brand-700"}`}
    >
      {label}
      <span aria-hidden>{!on ? "↕" : down ? "↓" : "↑"}</span>
    </button>
  );
}

function InviteRow({ invite: i, pending, onOpen, onReissue }: { invite: Invite; pending: boolean; onOpen: () => void; onReissue: () => void }) {
  const status = inviteStatus(i);
  const urgent = status.tone === "over" || status.tone === "soon";
  return (
    <li className={`relative flex items-center gap-3 px-4 py-3.5 hover:bg-gray-50 lg:gap-4 ${COLS}`}>
      <div className="min-w-0 flex-1 lg:contents">
        <button type="button" onClick={onOpen} className="block max-w-full truncate text-left font-bold after:absolute after:inset-0">
          {nameOf(i)}
        </button>
        <p className={`text-[13px] font-bold ${TONE[status.tone]}`}>
          {status.text}
          {i.group === "waiting" && <span className="ml-2 hidden font-medium text-gray-600 lg:inline">{i.untilLabel}</span>}
        </p>
        <p className={`mt-0.5 line-clamp-2 break-words text-[13px] lg:mt-0 ${i.memo ? "text-gray-600" : "text-brand-700"}`}>{i.memo || "＋ メモを書く"}</p>
      </div>
      <span className="hidden text-sm text-gray-700 lg:block">{i.createdLabel}</span>
      {i.group === "waiting" && (
        <button
          type="button"
          aria-label={`${nameOf(i)}のリンクを出し直す`}
          disabled={pending}
          onClick={onReissue}
          className={`relative ${urgent ? "btn-soft" : "btn-secondary hidden lg:inline-flex"} px-4`}
        >
          出し直す
        </button>
      )}
      {!(i.group === "waiting" && urgent) && <Icon name="next" className="h-5 w-5 text-gray-400 lg:hidden" />}
    </li>
  );
}

function OneHead({ invite: i }: { invite: Invite }) {
  const status = inviteStatus(i);
  return (
    <div>
      <h2 className="break-words pr-10 text-xl font-bold">{nameOf(i)}</h2>
      <p className="mt-1 text-sm">
        <span className={`mr-3 font-bold ${TONE[status.tone]}`}>{status.text}</span>
        {i.createdLabel}に作成{i.group === "waiting" && `、${i.untilLabel}まで`}
      </p>
    </div>
  );
}

function Fields({ invite, submitLabel, pending, onSubmit }: { invite?: Invite; submitLabel: string; pending: boolean; onSubmit: (fd: FormData) => void }) {
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault(); // action に渡すと、送ったあと入力が消えてしまう
        onSubmit(new FormData(e.currentTarget));
      }}
    >
      <label className="block">
        <span className="mb-1.5 block text-sm font-bold">送る相手</span>
        <input name="label" maxLength={LABEL_MAX} defaultValue={invite?.label} placeholder="例：インスタから来たAさん" className="input" />
      </label>
      <label className="block">
        <span className="mb-1.5 flex items-center justify-between text-sm font-bold">
          メモ
          <span className="badge bg-gray-200 text-gray-700">先生だけに見えます</span>
        </span>
        <textarea name="memo" rows={3} maxLength={MEMO_MAX} defaultValue={invite?.memo} placeholder="例：LINEで送った。まだ返事なし" className="input" />
      </label>
      <button className="btn-primary w-full py-3" disabled={pending}>
        {pending ? "お待ちください…" : submitLabel}
      </button>
    </form>
  );
}

function Ready({ name, link, until, again, salonName }: { name: string; link: string; until: string; again: boolean; salonName: string }) {
  const message = inviteMessage(salonName, until);
  return (
    <>
      <div>
        <h2 className="pr-10 text-xl font-bold">{again ? "新しいリンクができました" : "招待リンクができました"}</h2>
        <p className="mt-1 break-words text-sm">
          {name}専用・{until}まで（{INVITE_DAYS}日間）・登録は1回だけ
        </p>
      </div>
      <div className="rounded-xl bg-brand-50 p-4 text-[15px] leading-relaxed">
        {message}
        <p className="mt-1 break-all text-brand-700">{link}</p>
      </div>
      <div className="space-y-2">
        <CopyButton text={`${message}\n${link}`} label="文とリンクをコピー" className="btn-primary w-full py-3" />
        <CopyButton text={link} label="リンクだけコピー" className="btn-secondary w-full py-3" />
      </div>
      <p className="rounded-lg bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">リンクが見られるのは、この画面だけです。閉じる前にコピーしてください。</p>
      {again && <p className="text-sm text-gray-600">前のリンクは、もう使えません。メモはそのまま残ります。</p>}
    </>
  );
}
