import { requireSalonUser } from "@/lib/auth";
import { MyLogin } from "@/app/account/MyLogin";

export default async function SupporterAccountPage() {
  return <MyLogin me={await requireSalonUser("SUPPORTER")} />;
}
