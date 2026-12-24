import Link from "next/link";
import { GROUPS, TONE, lookOf, statusWords, type Group } from "@/lib/clientBoard";
import { listClients, type ListedClient } from "@/lib/clientList";
import { MOODS } from "@/lib/platform";
import { Icon } from "@/components/Icons";
import { MoodLine } from "@/components/MoodLine";
import { Row, RowList } from "@/components/RowList";
import { ToneFace } from "@/components/ToneFace";

/** 相談者の一覧。上の数字を押すと、その状態の人だけになる。selectedId は、PCで右に開いている人 */
export async function ClientList({ salonId, group, q = "", find = false, selectedId }: { salonId: string; group?: Group; q?: string; find?: boolean; selectedId?: string }) {
  const people = await listClients(salonId, q);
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
      <div className="grid grid-cols-3 gap-2">
        {GROUPS.map((g) => (
          <Link
            key={g.key}
            href={group === g.key ? `/s/clients${q ? `?q=${encodeURIComponent(q)}` : ""}` : `/s/clients?g=${g.key}${search}`}
            aria-current={group === g.key ? "true" : undefined}
            className={`rounded-xl px-3 py-2.5 ${TONE[g.key].panel} ${TONE[g.key].text} ${group === g.key ? "ring-2 ring-current" : ""}`}
          >
            <span className="block text-xs font-bold">{g.tile}</span>
            <span className="text-2xl font-bold leading-tight">
              {inGroup(g.key).length}
              <span className="text-sm">人</span>
            </span>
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
              <Person key={p.id} person={p} away={g.key === "away"} selected={p.id === selectedId} />
            ))}
          </RowList>
        </section>
      ))}
    </div>
  );
}

function Person({ person: p, away, selected }: { person: ListedClient; away: boolean; selected: boolean }) {
  const { tone } = lookOf(p.status);
  const mood = MOODS.find((m) => m.value === p.moods[p.moods.length - 1])?.label;
  return (
    <Row
      href={`/s/clients/${p.id}`}
      selected={selected}
      mark={<ToneFace name={p.name} tone={tone} />}
      title={`${p.name}さん`}
      note={
        <>
          <span className={`block truncate text-[13px] font-bold ${TONE[tone].text}`}>{statusWords(p)}</span>
          {p.concern}
        </>
      }
      end={
        away ? undefined : mood ? (
          <span className="flex w-16 shrink-0 flex-col items-center text-[11px] text-gray-600">
            <MoodLine moods={p.moods} className="h-7 w-16" />
            {mood}
          </span>
        ) : (
          <span />
        )
      }
      side={
        away && (
          <Link href={`/s/clients/${p.id}?voice=1`} className="btn-soft px-3.5">
            <Icon name="mic" className="h-4 w-4" />
            声を送る
          </Link>
        )
      }
    />
  );
}
