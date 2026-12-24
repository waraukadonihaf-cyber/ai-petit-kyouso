import { baseUrl, requireRole } from "@/lib/auth";
import { adminClients } from "@/lib/adminClients";
import { ClientList } from "./ClientList";

export default async function AdminClientsPage() {
  await requireRole("OPS");
  const clients = await adminClients();
  return (
    <>
      <h1 className="text-2xl font-bold">相談者</h1>
      {clients.length === 0 ? <p className="card text-sm text-gray-600">まだ相談者がいません。</p> : <ClientList clients={clients} baseUrl={baseUrl()} />}
    </>
  );
}
