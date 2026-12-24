import { requireSalonUser } from "@/lib/auth";
import { aiEnabled } from "@/lib/ai";
import { BackHead } from "@/components/BackHead";
import { FileTeach } from "./FileTeach";

export default async function FileTeachPage() {
  await requireSalonUser("SUPPORTER");
  return (
    <div className="max-w-xl space-y-5">
      <BackHead href="/s/beliefs" title="資料から教える" />
      <FileTeach enabled={aiEnabled()} />
    </div>
  );
}
