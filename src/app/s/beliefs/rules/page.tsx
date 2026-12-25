import { requireSalonUser } from "@/lib/auth";
import { BackHead } from "@/components/BackHead";
import { Row, RowList, RowMark } from "@/components/RowList";

const RULES = [
  ["身の危険・暴力", "すぐ先生へ知らせます。相談者には、専門窓口の案内を出します。"],
  ["体調・薬・診断", "分身は答えず、先生に回します。"],
  ["離婚・親権などの法律", "分身は答えず、先生に回します。"],
];

export default async function RulesPage() {
  await requireSalonUser("SUPPORTER");
  return (
    <div className="max-w-xl space-y-5">
      <BackHead href="/s/beliefs/inside" title="分身が答えないこと" />
      <p className="phrase text-sm leading-relaxed text-gray-700">安全のための決まりです。運営が決めているので、ここでは変えられません。</p>
      <RowList>
        {RULES.map(([title, note]) => (
          <Row key={title} mark={<RowMark icon="shield" />} title={title} note={<span className="phrase whitespace-normal">{note}</span>} />
        ))}
      </RowList>
    </div>
  );
}
