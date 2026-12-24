import { CopyMessage } from "@/components/CopyMessage";
import { Icon } from "@/components/Icons";
import { InitialFace } from "@/components/InitialFace";
import { messageAboutClient, type ClientWatch } from "@/lib/clientWatch";

/** 相談者を押したときに出る中身。日時と対応の状況だけで、相談の本文は出さない */
export function ClientPanel({ client, baseUrl }: { client: ClientWatch; baseUrl: string }) {
  const message = messageAboutClient(client, baseUrl);
  const rows = [
    ["返事を待っている時間", client.waitLabel],
    ["最後に使った日", client.usedLabel],
    ["最後の書き込み", client.wroteLabel],
    ["始めた日", client.joinedLabel],
  ];
  return (
    <>
      <div className="flex items-center gap-3 pr-10">
        <InitialFace name={client.name} big />
        <div className="min-w-0">
          <h2 className="text-lg font-bold">{client.name} さん</h2>
          <p className="text-xs text-gray-600">{[client.salonName, client.supporterName].filter(Boolean).join("・")}</p>
        </div>
      </div>
      {client.dangers.length > 0 && (
        <section className="space-y-2">
          <h3 className="font-bold">危険な相談</h3>
          <ul className="card divide-y divide-gray-100 overflow-hidden p-0 text-sm">
            {client.dangers.map((d, i) => (
              <li key={i} className={`flex items-center justify-between gap-3 px-4 py-3 ${d.handled ? "" : "bg-red-50"}`}>
                <span className="font-bold">{d.label}</span>
                {d.handled ? <span className="text-gray-700">対応ずみ（{d.handled}後）</span> : <span className="font-bold text-red-700">先生の返事待ち</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="space-y-2">
        <h3 className="font-bold">いまの様子</h3>
        <dl className="card divide-y divide-gray-100 p-0 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <dt className="text-gray-700">{label}</dt>
              <dd className="font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <p className="flex gap-2 text-sm text-gray-700">
        <Icon name="shield" className="mt-0.5 h-4 w-4 text-brand-700" />
        相談の中身は、ここには出ません。
      </p>
      {message && <CopyMessage message={message} />}
    </>
  );
}
