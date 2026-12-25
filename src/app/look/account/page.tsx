import { EntryBox, EntryRow } from "@/components/EntryScreen";
import { Icon } from "@/components/Icons";
import { MyPageView } from "@/components/client/MyPageView";
import { requireSalonUser } from "@/lib/auth";
import { SAMPLE_CLIENT } from "@/lib/lookSample";

export default async function LookAccount() {
  await requireSalonUser("SUPPORTER");
  return (
    <MyPageView name={SAMPLE_CLIENT.name}>
      <EntryBox>
        <EntryRow icon={<Icon name="people" className="h-5 w-5 text-brand-700" />} title="ログインID" value="mihon" />
        <EntryRow icon={<Icon name="shield" className="h-5 w-5 text-brand-700" />} title="パスワード" value="••••••••" />
      </EntryBox>
    </MyPageView>
  );
}
