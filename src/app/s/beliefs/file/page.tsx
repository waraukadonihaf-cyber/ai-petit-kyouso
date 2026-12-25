import { requireSalonUser } from "@/lib/auth";
import { aiEnabled } from "@/lib/ai";
import { BackHead } from "@/components/BackHead";
import { FileTeach } from "./FileTeach";

export default async function FileTeachPage() {
  await requireSalonUser("SUPPORTER");
  return (
    <div className="max-w-xl space-y-5">
      <BackHead href="/s/beliefs/list" title="手持ちの資料から書く" />
      <FileTeach enabled={aiEnabled()} />
    </div>
  );
}
