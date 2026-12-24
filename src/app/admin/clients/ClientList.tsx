"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/Icons";
import { InitialFace } from "@/components/InitialFace";
import { Chip, Pager, Pick } from "@/components/ListControls";
import { SidePanel } from "@/components/SidePanel";
import { CLIENT_SORTS, UNUSED_DAYS, selectClients, type ClientConcern, type ClientFilter, type ClientSort, type ClientWatch } from "@/lib/clientWatch";
import { ClientPanel } from "./ClientPanel";

const PER_PAGE = 50;
const COLS = "lg:grid lg:grid-cols-[1.5fr_1.7fr_1.2fr_1.1fr_1rem]";
const TABS: [ClientConcern | "ALL", string][] = [["ALL", "すべて"], ["danger", "危険な相談"], ["wait", "1日以上待っている"], ["unused", "使っていない"]];
const SORT_OPTIONS = Object.entries(CLIENT_SORTS) as [ClientSort, string][];
const CONCERN_TEXT: Record<ClientConcern, string> = {
  danger: "危険な相談・先生の返事待ち",
  wait: "1日以上待っています",
  unused: "しばらく使っていません",
};

/** 相談者ひとりずつの様子。心配な人が上。押すと、その人の様子が出る */
export function ClientList({ clients, baseUrl }: { clients: ClientWatch[]; baseUrl: string }) {
  const [filter, setFilter] = useState<ClientFilter>({ concern: "ALL", salonId: "", query: "", sort: "concern" });
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);

  const change = (part: Partial<ClientFilter>) => {
    setFilter({ ...filter, ...part });
    setPage(0);
  };
  const salons = [...new Map(clients.filter((c) => c.salonId).map((c) => [c.salonId, c.salonName]))].sort((a, b) => a[1].localeCompare(b[1], "ja"));
  const found = selectClients(clients, filter);
  const at = Math.min(page, Math.max(0, Math.ceil(found.length / PER_PAGE) - 1));
  const open = clients.find((c) => c.id === openId);

  return (
    <>
      <div ref={top} className="flex scroll-mt-4 flex-wrap gap-1.5">
        {TABS.map(([key, label]) => {
          const count = key === "ALL" ? clients.length : clients.filter((c) => c.concerns.includes(key)).length;
          return (
            <Chip key={key} on={filter.concern === key} urgent={key === "danger" && count > 0} onClick={() => change({ concern: key })}>
              {label} {count}
            </Chip>
          );
        })}
      </div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <input type="search" aria-label="名前で探す" placeholder="名前で探す" value={filter.query} onChange={(e) => change({ query: e.target.value })} className="input lg:w-72" />
        <div className="flex flex-wrap gap-2 lg:ml-auto">
          <Pick label="サロン" value={filter.salonId} options={[["", "すべて"], ...salons]} on={!!filter.salonId} onChange={(salonId) => change({ salonId })} />
          <Pick label="並べ替え" value={filter.sort} options={SORT_OPTIONS} on={filter.sort !== "concern"} onChange={(sort) => change({ sort })} />
        </div>
      </div>

      {found.length === 0 ? (
        <p className="card text-sm text-gray-600">あてはまる人がいません。</p>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className={`hidden gap-3 border-b border-gray-200 bg-gray-50 px-4 py-2.5 text-xs font-bold text-gray-600 ${COLS}`}>
            <span>相談者</span>
            <span>様子</span>
            <span>返事を待っている時間</span>
            <span>最後に使った日</span>
          </div>
          <ul>
            {found.slice(at * PER_PAGE, (at + 1) * PER_PAGE).map((c) => (
              <li key={c.id} className="border-b border-gray-100 last:border-0">
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setOpenId(c.id)}
                  className={`flex w-full items-center gap-3 px-4 py-3 text-left text-sm ${c.concerns[0] === "danger" ? "bg-red-50 hover:bg-red-100" : "hover:bg-brand-50"} ${COLS}`}
                >
                  <span className="flex min-w-0 flex-1 items-center gap-3">
                    <InitialFace name={c.name} />
                    <span className="min-w-0 space-y-0.5">
                      <span className="block truncate font-bold">{c.name} さん</span>
                      <span className="block truncate text-xs text-gray-600">{c.salonName}</span>
                      <span className="block space-y-0.5 lg:hidden">
                        <Mark client={c} />
                        <span className="block text-xs text-gray-700">
                          {c.waitMs > 0 && `返事待ち ${c.waitLabel}・`}最後に使った日 {c.usedLabel}
                        </span>
                      </span>
                    </span>
                  </span>
                  <span className="hidden lg:block">{c.concerns.length || c.handledDay ? <Mark client={c} /> : <span className="text-gray-500">ー</span>}</span>
                  <span className={`hidden lg:block ${c.concerns.includes("wait") ? "font-bold text-amber-800" : c.waitMs ? "" : "text-gray-500"}`}>{c.waitLabel}</span>
                  <span className={`hidden lg:block ${c.concerns.includes("unused") ? "font-bold text-amber-800" : ""}`}>{c.usedLabel}</span>
                  <Icon name="next" className="h-4 w-4 text-gray-400" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Pager
        total={found.length}
        page={at}
        perPage={PER_PAGE}
        onTurn={(to) => {
          setPage(to);
          top.current?.scrollIntoView();
        }}
      />
      <p className="text-xs text-gray-600">「使っていない」は、{UNUSED_DAYS}日以上アプリを開いていない人です。相談の中身や気持ちの記録は、ここには出ません。</p>

      {open && (
        <SidePanel label={`${open.name} さん`} onClose={() => setOpenId(null)}>
          <ClientPanel client={open} baseUrl={baseUrl} />
        </SidePanel>
      )}
    </>
  );
}

function Mark({ client }: { client: ClientWatch }) {
  const concern = client.concerns[0];
  if (!concern && !client.handledDay) return null;
  const [text, dot] = !concern ? ["text-gray-600", "bg-emerald-500"] : concern === "danger" ? ["text-red-700", "bg-red-600"] : ["text-amber-800", "bg-amber-500"];
  return (
    <span className={`flex items-center gap-1.5 text-xs font-bold ${text}`}>
      <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
      {concern ? CONCERN_TEXT[concern] : `危険な相談（${client.handledDay}）は対応ずみ`}
    </span>
  );
}
