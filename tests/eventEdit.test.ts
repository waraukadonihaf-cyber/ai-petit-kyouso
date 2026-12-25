// 予定を直したときの通し試験。TEST_DATABASE_URL（名前に test を含むDB）があるときだけ動く。
import { beforeAll, describe, expect, it } from "vitest";
import { jstLocal, parseJstLocal } from "@/lib/platform";

const url = process.env.TEST_DATABASE_URL;
const enabled = Boolean(url && /test/.test(url));
const DAY = 24 * 60 * 60 * 1000;

it("日時の入力欄の値は、日本時間で行き来できる", () => {
  expect(jstLocal(new Date("2026-12-28T11:00:00Z"))).toBe("2026-12-28T20:00");
  expect(parseJstLocal("2026-12-28T20:00")?.toISOString()).toBe("2026-12-28T11:00:00.000Z");
});

describe.skipIf(!enabled)("予定をあとから直す", () => {
  let prisma: typeof import("@/lib/db").prisma;
  let editEvent: typeof import("@/lib/eventData").editEvent;
  let salonId = "";
  let id = "";
  const first = new Date(Date.now() + 3 * DAY);
  const base = { title: "座談会", startsAt: first, durationMin: 60, capacity: 0, place: "", note: "", bring: "", memo: "" };
  const from = async () => (await prisma.eventEntry.findMany({ where: { eventId: id } })).map((e) => e.movedFrom?.getTime() ?? null);

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    ({ prisma } = await import("@/lib/db"));
    ({ editEvent } = await import("@/lib/eventData"));
    salonId = (await prisma.salon.create({ data: { name: "試験", supporterName: "先生" } })).id;
    const people = await Promise.all(["A", "B"].map((name) => prisma.user.create({ data: { name, role: "CLIENT", salonId } })));
    id = (await prisma.event.create({ data: { ...base, salonId, kind: "ROUNDTABLE", entries: { create: people.map((p) => ({ clientId: p.id })) } } })).id;
  });

  it("参加方法だけなら知らせない。日時を変えたら、最初の日時を残して知らせる", async () => {
    expect(await editEvent(salonId, id, { ...base, place: "https://zoom.example/j/1" })).toBe("ok");
    expect(await from()).toEqual([null, null]);
    await editEvent(salonId, id, { ...base, startsAt: new Date(first.getTime() + DAY) });
    await editEvent(salonId, id, { ...base, startsAt: new Date(first.getTime() + 2 * DAY) });
    expect(await from()).toEqual([first.getTime(), first.getTime()]);
    await editEvent(salonId, id, base);
    expect(await from()).toEqual([null, null]);
  });

  it("定員は申し込んだ人数より減らせず、ほかのサロンや始まった予定は直せない", async () => {
    expect(await editEvent(salonId, id, { ...base, capacity: 1 })).toBe("few");
    expect(await editEvent("other", id, base)).toBe("gone");
    await prisma.event.update({ where: { id }, data: { startsAt: new Date(Date.now() - 1000) } });
    expect(await editEvent(salonId, id, base)).toBe("gone");
  });

  it("個別セッションは、選んだ相談者だけのものになる", async () => {
    const { addSession, clientEvent, clientEvents, lastSessionPlace } = await import("@/lib/eventData");
    const [a, b] = await prisma.user.findMany({ where: { salonId }, orderBy: { name: "asc" } });
    const place = "https://meet.google.com/abc";
    const data = { startsAt: first, durationMin: 60, place, note: "", bring: "" };
    expect(await addSession(salonId, a.id, data)).toBe(true);
    expect(await addSession("other", a.id, data)).toBe(false);
    const [session] = (await clientEvents(salonId, a.id)).mine.filter((e) => e.kind === "SESSION");
    expect((await clientEvents(salonId, b.id)).others).toEqual([]);
    expect(await clientEvent(salonId, b.id, session.id)).toBeNull();
    expect((await clientEvent(salonId, a.id, session.id))?.joined).toBe(true);
    expect(await lastSessionPlace(salonId)).toBe(place);
  });
});
