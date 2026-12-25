import Link from "next/link";
import { prisma } from "@/lib/db";
import { GROUPS, TONE, lookOf, rowWords, type Group } from "@/lib/clientBoard";
import { listClients, type ListedClient } from "@/lib/clientList";
import { Icon } from "@/components/Icons";
import { Row, RowList } from "@/components/RowList";
import { ToneFace } from "@/components/ToneFace";

const CHIPS: { key?: Group; label: string }[] = [{ label: "すべて" }, { key: "wait", label: "返事待ち" }, { key: "away", label: "離れそう" }];

/** 相談者の一覧。返事を待っている人がいつも上に出る。上のボタンを押すと、その状態の人だけになる。selectedId は、PCで右に開いている人 */
export async function ClientList({ salonId, group, q = "", find = false, selectedId }: { salonId: string; group?: Group; q?: string; find?: boolean; selectedId?: string }) {
  const [people, salon] = await Promise.all([
    listClients(salonId, q),
    prisma.salon.findUniqueOrThrow({ where: { id: salonId }, select: { phase1HoldAll: true } }),
  ]);
  const inGroup = (g: Group) => people.filter((p) => lookOf(p.status).group === g);
  const search = q ? `&q=${encodeURIComponent(q)}` : "";
  const shown = GROUPS.filter((g) => (!group || g.key === group) && inGroup(g.key).length > 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">相談者</h1>
        <div className="flex gap-2">
          {!q && !find && (
            <Link href="/s/clients?find=1" aria-label="名前・悩みで探す" className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-300 hover:bg-gray-50">
              <Icon name="search" />
            </Link>
          )}
          <Link href="/s/invites" className="btn-soft px-4">
            招待する
          </Link>
        </div>
      </div>
      {(q || find) && (
        <form action="/s/clients" className="flex items-center gap-3">
          <input type="search" name="q" defaultValue={q} autoFocus={!q} placeholder="名前・悩みで探す" aria-label="名前・悩みで探す" enterKeyHint="search" className="input" />
          <Link href="/s/clients" className="shrink-0 text-sm underline">
            やめる
          </Link>
        </form>
      )}
      <div className="flex flex-wrap gap-2">
        {CHIPS.map((c) => (
          <Link
            key={c.label}
            href={`/s/clients${c.key ? `?g=${c.key}${search}` : q ? `?${search.slice(1)}` : ""}`}
            aria-current={group === c.key ? "true" : undefined}
            className={`rounded-full border px-3.5 py-2 text-[13px] font-bold ${group === c.key ? "border-fill bg-fill text-on-fill" : "border-gray-300 bg-white hover:bg-gray-50"}`}
          >
            {c.label} {c.key ? inGroup(c.key).length : people.length}
          </Link>
        ))}
      </div>
      {shown.length === 0 && (
        <p className="card text-sm text-gray-600">{q ? "見つかりませんでした。" : group ? "いまはいません。" : "まだいません。「招待する」から相談者を招待できます。"}</p>
      )}
      {shown.map((g) => (
        <section key={g.key}>
          <h2 className="mb-2 font-bold">{g.heading}</h2>
          <RowList>
            {inGroup(g.key).map((p) => (
              <Person key={p.id} person={p} voice={group === "away"} selected={p.id === selectedId} />
            ))}
          </RowList>
        </section>
      ))}
      {group !== "away" && inGroup("wait").length > 0 && (
        <p className="text-xs leading-relaxed text-gray-600">
          {salon.phase1HoldAll ? "いまは全件を確認する期間です。返事は、すべて先生が確認してから送ります。" : "返事待ちになるのは、分身が判断を保留したものだけです。"}
        </p>
      )}
    </div>
  );
}

function Person({ person: p, voice, selected }: { person: ListedClient; voice: boolean; selected: boolean }) {
  const { tone } = lookOf(p.status);
  const words = <span className={`shrink-0 text-xs font-bold ${TONE[tone].text}`}>{rowWords(p)}</span>;
  return (
    <Row
      href={`/s/clients/${p.id}`}
      selected={selected}
      mark={<ToneFace name={p.name} tone={tone} />}
      title={
        <span className="flex items-baseline justify-between gap-2">
          <span className="min-w-0 break-words">{p.name}さん</span>
          {!voice && words}
        </span>
      }
      note={
        <>
          {voice && <span className="block">{words}</span>}
          <span className="flex items-center gap-2 text-[13px]">
            <span className="min-w-0 flex-1 truncate">{p.last}</span>
            {p.waitingCount > 1 && (
              <span className="shrink-0 rounded-full bg-fill px-2 text-xs font-bold leading-5 text-on-fill" aria-label={`${p.waitingCount}通`}>
                {p.waitingCount}
              </span>
            )}
          </span>
        </>
      }
      end={voice ? undefined : <></>}
      side={
        voice && (
          <Link href={`/s/clients/${p.id}?voice=1`} className="btn-soft px-3.5">
            <Icon name="mic" className="h-4 w-4" />
            声を送る
          </Link>
        )
      }
    />
  );
}
