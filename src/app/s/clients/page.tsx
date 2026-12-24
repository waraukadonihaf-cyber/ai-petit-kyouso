import { requireSalonUser } from "@/lib/auth";
import { GROUPS } from "@/lib/clientBoard";
import { ClientList } from "./ClientList";

export default async function ClientsPage({ searchParams }: PageProps<"/s/clients">) {
  const me = await requireSalonUser("SUPPORTER");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 50) : "";
  const group = GROUPS.find((g) => g.key === sp.g)?.key;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[380px_minmax(0,1fr)]">
      <ClientList salonId={me.salonId} q={q} group={group} find={sp.find === "1"} />
      <p className="hidden self-start rounded-2xl border border-gray-200 p-10 text-center text-sm text-gray-600 lg:block">名前を選ぶと、ここにその人のことが出ます。</p>
    </div>
  );
}
