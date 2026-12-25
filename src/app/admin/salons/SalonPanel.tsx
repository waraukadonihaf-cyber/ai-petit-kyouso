"use client";

import Link from "next/link";
import { useState } from "react";
import { CopyMessage } from "@/components/CopyMessage";
import { Icon } from "@/components/Icons";
import { InitialFace } from "@/components/InitialFace";
import { messageToSupporter, type SalonStatus } from "@/lib/salonStatus";
import type { Note } from "@/lib/opsNotes";
import type { Support } from "@/lib/support";
import { updateSalonFlags } from "../actions";
import { Field } from "./Field";
import { OpsNotes } from "./OpsNotes";

export type SalonCare = { support: Support; notes: Note[] };

/** サロンを押したときに出る中身。名前と日時だけで、相談の本文は出さない */
export function SalonPanel({ salon, care, queueUrl, onSaved }: { salon: SalonStatus; care: SalonCare; queueUrl: string; onSaved: () => void }) {
  const [settings, setSettings] = useState(false);
  return (
    <>
      <div className="flex items-center gap-3 pr-10">
        <InitialFace name={salon.supporterName} big />
        <div className="min-w-0">
          <h2 className="text-lg font-bold">{salon.name}</h2>
          <p className="text-xs text-gray-600">
            {salon.supporterName}・相談者 {salon.clients}人
          </p>
        </div>
      </div>
      {settings ? (
        <Settings salon={salon} onBack={() => setSettings(false)} onSaved={onSaved} />
      ) : (
        <Status salon={salon} care={care} queueUrl={queueUrl} onSettings={() => setSettings(true)} />
      )}
    </>
  );
}

function Status({ salon, care, queueUrl, onSettings }: { salon: SalonStatus; care: SalonCare; queueUrl: string; onSettings: () => void }) {
  const message = messageToSupporter(salon, queueUrl);

  return (
    <>
      {salon.concern === "urgent" && (
        <Link href="/admin/alerts" className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-800">
          <Icon name="bell" />
          <span className="flex-1">急ぎの相談があります</span>
          <span className="underline">通知を見る</span>
        </Link>
      )}
      <dl className="grid grid-cols-2 gap-2.5">
        <Num label="この7日に返事を届けた人" value={`${care.support.people}人`} />
        <Num label="24時間以内に返せた" value={care.support.withinDay === null ? null : `${care.support.withinDay}%`} />
        <Num label="返事を待っている人" value={`${salon.waiting.length}人`} />
        <Num label="1通にかかった時間" value={care.support.each} />
      </dl>
      <OpsNotes salon={salon} care={care} />
      <People title="返事を待っている人" empty="いま、待っている人はいません。" people={salon.waiting.map((w) => ({ ...w, name: w.count > 1 ? `${w.name} さん（${w.count}件）` : `${w.name} さん` }))} />
      <People title="しばらく書き込みがない人" empty="いません。" people={salon.quiet.map((p) => ({ ...p, name: `${p.name} さん` }))} />
      <p className="flex gap-2 text-sm text-gray-700">
        <Icon name="shield" className="mt-0.5 h-4 w-4 text-brand-700" />
        相談の中身は、ここには出ません。
      </p>
      <div className="space-y-2">
        {message && <CopyMessage message={message} />}
        <button type="button" className="btn-secondary w-full" onClick={onSettings}>
          サロンの設定
        </button>
      </div>
    </>
  );
}

/** 件数が少なくて数字にできないときは「まだ」 */
function Num({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="rounded-xl border border-gray-200 p-3.5">
      <dt className="text-xs text-gray-600">{label}</dt>
      <dd className={`mt-1 text-xl font-bold tabular-nums ${value ? "" : "text-gray-500"}`}>{value ?? "まだ"}</dd>
    </div>
  );
}

function People({ title, empty, people }: { title: string; empty: string; people: { name: string; label: string; long?: boolean }[] }) {
  return (
    <section className="space-y-2">
      <h3 className="font-bold">
        {title}
        {people.length > 0 && <span className="ml-3">{people.length}人</span>}
      </h3>
      {people.length === 0 ? (
        <p className="text-sm text-gray-600">{empty}</p>
      ) : (
        <ul className="card divide-y divide-gray-100 p-0 text-sm">
          {people.map((p, i) => (
            <li key={i} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span className="min-w-0 truncate font-bold">{p.name}</span>
              <span className={`shrink-0 ${p.long ? "font-bold text-amber-800" : "text-gray-700"}`}>{p.label}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Settings({ salon, onBack, onSaved }: { salon: SalonStatus; onBack: () => void; onSaved: () => void }) {
  return (
    <form
      action={async (fd) => {
        await updateSalonFlags(fd);
        onSaved();
      }}
      className="space-y-4"
    >
      <h3 className="text-xl font-bold">サロンの設定</h3>
      <input type="hidden" name="salonId" value={salon.id} />
      <Field name="name" label="サロン名" defaultValue={salon.name} />
      <Field name="supporterName" label="返信元として見せる名前" defaultValue={salon.supporterName} />
      <Switch
        name="phase1HoldAll"
        on={salon.phase1HoldAll}
        label="返事は全部、先生が確認してから送る"
        note="オフにすると、先生が「自動で送る」にした考え方だけ、自動で返事をします。"
      />
      <Switch name="showAiNote" on={salon.showAiNote} label="相談者に「AIの補助あり」と表示する" />
      <div className="space-y-2 pt-2">
        <button className="btn-primary w-full py-3.5 text-base">保存する</button>
        <button type="button" className="btn-secondary w-full" onClick={onBack}>
          もどる
        </button>
      </div>
    </form>
  );
}

function Switch({ name, on, label, note }: { name: string; on: boolean; label: string; note?: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-4">
      <span className="flex-1 text-sm">
        <span className="font-bold">{label}</span>
        {note && <span className="block text-xs text-gray-600">{note}</span>}
      </span>
      <input
        type="checkbox"
        role="switch"
        name={name}
        defaultChecked={on}
        className="relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full bg-gray-300 transition before:absolute before:left-1 before:top-1 before:h-5 before:w-5 before:rounded-full before:bg-white before:transition checked:bg-fill checked:before:translate-x-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
      />
    </label>
  );
}
