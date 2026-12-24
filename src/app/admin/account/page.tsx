import { requireRole } from "@/lib/auth";
import { MyLogin } from "@/app/account/MyLogin";

export default async function AdminAccountPage() {
  return <MyLogin me={await requireRole("OPS")} />;
}
