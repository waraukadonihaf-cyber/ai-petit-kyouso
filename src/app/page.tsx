import Link from "next/link";
import { currentUser, homeFor } from "@/lib/auth";
import { publicSalons } from "@/lib/publicSalons";
import { CATEGORIES, POPULAR_WORDS, matchSalon } from "@/lib/platform";

export default async function Top({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 50) : "";
  const cat = typeof sp.cat === "string" ? sp.cat : "";
  const [user, salons] = await Promise.all([currentUser(), publicSalons()]);
  const searching = Boolean(q || cat);
  const results = salons.filter((s) => (!cat || s.category === cat) && matchSalon(s, q));
  const countBy = (name: string) => salons.filter((s) => s.category === name).length;
  const popular = [...salons].sort((a, b) => b.members - a.members).slice(0, 4);
  const fresh = salons.slice(0, 4);

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link href="/" className="font-bold">
            AIプチ教祖（仮）
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <a href="#category" className="hidden sm:inline">
              悩みから探す
            </a>
            <a href="#ranking" className="hidden sm:inline">
              ランキング・新着
            </a>
            {user ? (
              <Link href={homeFor(user.role)} className="btn-primary">
                マイページへ
              </Link>
            ) : (
              <Link href="/login" className="btn-secondary">
                ログイン
              </Link>
            )}
          </nav>
        </div>
      </header>

      <section className="bg-gradient-to-b from-teal-50 to-stone-50">
        <div className="mx-auto max-w-3xl space-y-5 px-4 py-14 text-center">
          <p className="text-xs font-bold tracking-widest text-teal-700">FIND YOUR SUPPORTER</p>
          <h1 className="text-3xl font-bold leading-snug sm:text-4xl">
            その悩みに、
            <br />
            伴走してくれる人がいる。
          </h1>
          <p className="text-sm text-stone-600">同じ道を歩いてきた伴走支援者が、毎日のやりとりで寄り添います。</p>
          <form action="/" className="mx-auto flex max-w-xl gap-2">
            <input name="q" defaultValue={q} className="input py-3 text-base" placeholder="悩み・キーワードで探す（例：夫の不倫）" />
            <button className="btn-primary shrink-0 px-6">探す</button>
          </form>
          <div className="flex flex-wrap justify-center gap-2">
            {POPULAR_WORDS.map((w) => (
              <Link key={w} href={`/?q=${encodeURIComponent(w)}#results`} className="badge border border-teal-200 bg-white px-3 py-1 text-teal-800">
                {w}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-5xl space-y-12 px-4 py-10">
        {searching && (
          <section id="results" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">「{cat || q}」に合う伴走支援者</h2>
              <Link href="/" className="text-sm text-teal-700 underline">
                条件をはずす
              </Link>
            </div>
            {results.length === 0 ? (
              <p className="card text-sm text-stone-600">まだ見つかりませんでした。ほかの言葉や、下の悩みのカテゴリーから探してみてください。</p>
            ) : (
              <SalonGrid salons={results} />
            )}
          </section>
        )}

        <section id="category" className="space-y-3">
          <h2 className="text-xl font-bold">悩みから探す</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {CATEGORIES.map((c) => (
              <Link key={c.name} href={`/?cat=${encodeURIComponent(c.name)}#results`} className="card space-y-1 hover:bg-stone-50">
                <p className="font-bold">{c.name}</p>
                <p className="text-xs text-stone-500">{c.hint}</p>
                <p className="text-right text-xs text-teal-700">{countBy(c.name)}人 →</p>
              </Link>
            ))}
          </div>
        </section>

        {!searching && (
          <section className="space-y-3">
            <h2 className="text-xl font-bold">ピックアップ伴走支援者</h2>
            {salons.length === 0 ? (
              <p className="card text-sm text-stone-600">いまは準備中です。まもなく伴走支援者の紹介が並びます。</p>
            ) : (
              <SalonGrid salons={salons.slice(0, 6)} />
            )}
          </section>
        )}

        {salons.length > 0 && (
          <section id="ranking" className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <h2 className="text-xl font-bold">人気ランキング</h2>
              <ol className="card divide-y divide-stone-100 p-0">
                {popular.map((s, i) => (
                  <li key={s.id}>
                    <Link href={`/t/${s.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-stone-50">
                      <span className="w-6 text-lg font-bold text-teal-700">{i + 1}</span>
                      <span className="flex-1">
                        <span className="block font-medium">{s.supporterName}</span>
                        <span className="text-xs text-stone-500">{s.category || "カテゴリー未設定"}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold">新しく開いたサロン</h2>
              <ul className="card divide-y divide-stone-100 p-0">
                {fresh.map((s) => (
                  <li key={s.id}>
                    <Link href={`/t/${s.id}`} className="flex items-center justify-between px-4 py-3 hover:bg-stone-50">
                      <span>
                        <span className="block font-medium">{s.name}</span>
                        <span className="text-xs text-stone-500">{s.category || "カテゴリー未設定"}</span>
                      </span>
                      <span className="badge bg-amber-100 text-amber-800">NEW</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <section className="card space-y-2 bg-teal-800 text-center text-white">
          <p className="text-lg font-bold">あなたの手が届く範囲を、もっと広く。</p>
          <p className="text-sm text-teal-100">伴走支援者として始めたい方は、運営までご連絡ください。（いまはテスト中のため招待制です）</p>
        </section>
      </main>
    </div>
  );
}

type SalonCard = Awaited<ReturnType<typeof publicSalons>>[number];

function SalonGrid({ salons }: { salons: SalonCard[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {salons.map((s) => (
        <Link key={s.id} href={`/t/${s.id}`} className="card flex flex-col gap-2 hover:bg-stone-50">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-100 text-lg font-bold text-teal-800">
              {s.supporterName.slice(0, 1)}
            </span>
            <div>
              <p className="text-xs text-stone-500">{s.category || "カテゴリー未設定"}</p>
              <p className="font-bold">{s.supporterName}</p>
            </div>
          </div>
          <p className="flex-1 text-sm leading-relaxed">{s.catchphrase || s.name}</p>
          <p className="flex items-center justify-between text-xs text-stone-500">
            <span className="text-teal-700">● 毎日のやりとりあり</span>
            <span>参加者 {s.members}人</span>
          </p>
        </Link>
      ))}
    </div>
  );
}
