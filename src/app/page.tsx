import Link from "next/link";
import { currentUser, homeFor } from "@/lib/auth";
import { publicSalons } from "@/lib/publicSalons";
import { CATEGORIES, POPULAR_WORDS, matchSalon } from "@/lib/platform";
import { Icon } from "@/components/Icons";
import { NightScene } from "@/components/NightScene";
import { SalonFace } from "@/components/SalonFace";
import { WhatYouGet } from "@/components/WhatYouGet";

/** 「いま、いちばん近いのはどれ？」に並べる心の声。選ぶと、そのカテゴリーの先生を出す */
const VOICES: { text: string; category: string }[] = [
  { text: "離婚したいのか、自分でもわからない。", category: "夫婦関係・不倫" },
  { text: "「お前が悪い」に、もう疲れた。", category: "モラハラ" },
  { text: "子どもに、また怒鳴ってしまった。", category: "子育て" },
  { text: "このまま、この仕事でいいのかな。", category: "仕事・キャリア" },
];

export default async function Top({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 50) : "";
  const cat = typeof sp.cat === "string" ? sp.cat.slice(0, 50) : "";
  const [user, salons] = await Promise.all([currentUser(), publicSalons()]);
  const searching = Boolean(q || cat);
  const results = salons.filter((s) => (!cat || s.category === cat) && matchSalon(s, q));
  const popular = [...salons].sort((a, b) => b.members - a.members).slice(0, 4);
  const fresh = salons.slice(0, 4);
  // 相談者ならそのまま相談へ。はじめての人は、まず近い悩みを選ぶところへ
  const talkHref = user?.role === "CLIENT" ? "/c/chat" : "#voices";

  return (
    <div className="flex flex-1 flex-col">
      <section className="relative overflow-hidden bg-night text-white">
        <NightScene className="absolute inset-x-0 bottom-0 h-[62%] w-full overflow-visible md:left-auto md:h-4/5 md:w-auto lg:h-full" />
        <div className="absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-night from-45% to-transparent md:hidden" />
        <div className="relative mx-auto flex min-h-[calc(100svh-1px)] max-w-5xl flex-col px-5 md:min-h-[680px]">
          <header className="flex items-center justify-between py-5 text-sm font-bold">
            <Link href="/">AIプチ教祖（仮）</Link>
            {user ? <Link href={homeFor(user.role)}>マイページへ</Link> : <Link href="/login">ログイン</Link>}
          </header>
          <div className="pt-6 md:pt-20">
            <p className="text-sm font-bold text-brand-400">午前2時14分</p>
            <h1 className="mt-3 font-serif text-[min(14.5vw,3.75rem)] font-black leading-tight tracking-tight md:text-7xl md:leading-tight">
              夫の不倫、
              <br />
              まだ誰にも
              <br />
              言えてない。
            </h1>
          </div>
          <div className="mt-auto pb-8 pt-72 md:mt-10 md:max-w-sm md:pb-20 md:pt-0">
            <p className="mb-4 font-bold leading-relaxed">
              今日の気持ちを話すと、
              <br />
              先生が目を通した返事が届く。
            </p>
            <a href={talkHref} className="btn-primary h-14 w-full text-base">
              今日の気持ちを話す
            </a>
          </div>
        </div>
      </section>

      {searching && (
        <section id="results" className="mx-auto w-full max-w-5xl scroll-mt-4 space-y-5 px-5 pt-14">
          <div className="flex items-end justify-between gap-3">
            <h2 className="phrase font-serif text-2xl font-black leading-snug">「{cat || q}」に寄りそう先生</h2>
            <Link href="/" className="shrink-0 text-sm text-brand-700 underline">
              条件をはずす
            </Link>
          </div>
          {results.length === 0 ? (
            <p className="card text-sm text-gray-600">まだ見つかりませんでした。ほかの言葉や、下の悩みから探してみてください。</p>
          ) : (
            <SalonGrid salons={results} />
          )}
        </section>
      )}

      <section id="voices" className="mx-auto w-full max-w-5xl scroll-mt-4 px-5 py-14 md:py-20">
        <h2 className="mb-6 font-serif text-3xl font-black leading-snug md:text-4xl md:leading-snug">
          いま、いちばん
          <br />
          近いのはどれ？
        </h2>
        <ul className="border-b-2 border-gray-900">
          {VOICES.map((v) => (
            <li key={v.category} className="border-t-2 border-gray-900">
              <Link href={`/?cat=${encodeURIComponent(v.category)}#results`} className="flex items-center gap-3 py-4 hover:text-brand-700">
                <span className="flex-1">
                  <span className="phrase block font-serif text-xl font-bold leading-relaxed">{v.text}</span>
                  <span className="text-xs font-bold text-brand-700">{v.category}</span>
                </span>
                <Icon name="next" />
              </Link>
            </li>
          ))}
        </ul>

        <div id="category" className="mt-10 scroll-mt-4 space-y-4">
          <p className="font-bold">ほかの悩み・言葉から探す</p>
          <form action="/#results" className="flex max-w-xl gap-2">
            <input name="q" defaultValue={q} aria-label="悩み・キーワード" className="input rounded-full px-5 py-3" placeholder="例：夫の不倫" />
            <button className="btn-primary shrink-0 px-6">探す</button>
          </form>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <Chip key={c.name} href={`/?cat=${encodeURIComponent(c.name)}#results`}>
                {c.name}
              </Chip>
            ))}
            {POPULAR_WORDS.filter((w) => !CATEGORIES.some((c) => c.name === w)).map((w) => (
              <Chip key={w} href={`/?q=${encodeURIComponent(w)}#results`}>
                {w}
              </Chip>
            ))}
          </div>
        </div>
      </section>

      <WhatYouGet />

      <main className="mx-auto w-full max-w-5xl space-y-14 px-5 py-14 md:py-20">
        {!searching && (
          <section className="space-y-5">
            <h2 className="font-serif text-3xl font-black leading-snug md:text-4xl md:leading-snug">
              同じ道を歩いてきた
              <br className="sm:hidden" />
              先生がいます。
            </h2>
            {salons.length === 0 ? (
              <p className="card text-sm text-gray-600">いまは準備中です。まもなく先生の紹介が並びます。</p>
            ) : (
              <SalonGrid salons={salons.slice(0, 6)} />
            )}
          </section>
        )}

        {salons.length > 0 && (
          <section id="ranking" className="grid gap-10 md:grid-cols-2">
            <SalonList title="人気の先生" salons={popular} ranked />
            <SalonList title="新しく開いたサロン" salons={fresh} />
          </section>
        )}

        <section className="rounded-3xl bg-fill p-7 text-on-fill md:p-10">
          <p className="phrase font-serif text-2xl font-black leading-snug">あなたの手が届く範囲を、もっと広く。</p>
          <p className="mt-2 text-sm">先生として始めたい方は、運営までご連絡ください。（いまはテスト中のため招待制です）</p>
        </section>
      </main>
    </div>
  );
}

type SalonCard = Awaited<ReturnType<typeof publicSalons>>[number];

function Chip({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="rounded-full bg-brand-100 px-4 py-2 text-sm font-bold text-gray-900 hover:bg-brand-200">
      {children}
    </Link>
  );
}

function SalonGrid({ salons }: { salons: SalonCard[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {salons.map((s) => (
        <Link key={s.id} href={`/t/${s.id}`} className="group relative block aspect-[4/5] overflow-hidden rounded-3xl bg-night">
          <SalonFace salon={s} className="h-full w-full transition group-hover:scale-[1.02]" textClass="text-[9rem]" />
          {s.category && <span className="badge absolute left-4 top-4 bg-white text-gray-900">{s.category}</span>}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/55 to-transparent p-5 pt-20 text-white">
            <p className="font-serif text-2xl font-black">{s.supporterName}</p>
            <p className="phrase mt-1 text-sm leading-relaxed">{s.catchphrase || s.name}</p>
            <p className="mt-2 text-xs text-white/80">参加者 {s.members}人</p>
          </div>
        </Link>
      ))}
    </div>
  );
}

function SalonList({ title, salons, ranked }: { title: string; salons: SalonCard[]; ranked?: boolean }) {
  const List = ranked ? "ol" : "ul";
  return (
    <div>
      <h2 className="mb-3 font-serif text-2xl font-black">{title}</h2>
      <List className="space-y-1">
        {salons.map((s, i) => (
          <li key={s.id}>
            <Link href={`/t/${s.id}`} className="flex items-center gap-4 rounded-2xl py-2 hover:text-brand-700">
              {ranked && <span className="w-5 text-center font-serif text-xl font-black text-brand-700">{i + 1}</span>}
              <SalonFace salon={s} className="h-16 w-16 rounded-2xl" textClass="text-2xl" />
              <span className="flex-1">
                <span className="block font-bold">{ranked ? s.supporterName : s.name}</span>
                <span className="text-xs text-gray-600">{s.category || "カテゴリー未設定"}</span>
              </span>
              <Icon name="next" className="h-4 w-4 text-gray-400" />
            </Link>
          </li>
        ))}
      </List>
    </div>
  );
}
