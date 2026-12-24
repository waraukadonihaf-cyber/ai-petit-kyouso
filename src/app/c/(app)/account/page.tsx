import { requireSalonUser } from "@/lib/auth";
import { MyLogin } from "@/app/account/MyLogin";

export default async function ClientAccountPage() {
  return <MyLogin me={await requireSalonUser("CLIENT")} title="設定" />;
}
