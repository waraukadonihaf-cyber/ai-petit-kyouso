import { describe, expect, it } from "vitest";
import { DEFAULT_PREFS, NOW_TEXT, goesToMorning, isNight, isPushEndpoint, kindOf, morningDue, morningText, sendsNow } from "@/lib/notifyRules";
import { agoLabel } from "@/lib/time";

const jst = (s: string) => new Date(`2026-12-${s}:00+09:00`);
const day = jst("24T15:00");
const night = jst("24T23:00");
const none = { caution: 0, direct: 0, consult: 0, event: 0, work: 0 };

describe("先生のスマホへの通知", () => {
  it("夜は、22時から朝8時の前まで（日本時間）", () => {
    expect(["24T21:59", "24T22:00", "25T03:00", "25T07:59", "25T08:00"].map((t) => isNight(jst(t)))).toEqual([false, true, true, true, false]);
  });

  it("要注意は夜でもすぐ。直接話したいは、夜なら朝にまとめる", () => {
    expect(sendsNow(DEFAULT_PREFS, "caution", night)).toBe(true);
    expect(sendsNow(DEFAULT_PREFS, "direct", day)).toBe(true);
    expect(sendsNow(DEFAULT_PREFS, "direct", night)).toBe(false);
    expect(goesToMorning(DEFAULT_PREFS, "direct", night)).toBe(true);
    expect(goesToMorning(DEFAULT_PREFS, "direct", day)).toBe(false);
    expect(sendsNow({ ...DEFAULT_PREFS, quietNight: false }, "direct", night)).toBe(true);
  });

  it("ふつうの相談は朝にまとめ、ワークは受け取らない", () => {
    expect(sendsNow(DEFAULT_PREFS, "consult", day)).toBe(false);
    expect(goesToMorning(DEFAULT_PREFS, "consult", day)).toBe(true);
    expect(sendsNow(DEFAULT_PREFS, "work", day) || goesToMorning(DEFAULT_PREFS, "work", day)).toBe(false);
    expect([kindOf("CAUTION"), kindOf("DIRECT"), kindOf("REVIEW"), kindOf("NONE")]).toEqual(["caution", "direct", "consult", "consult"]);
  });

  it("朝のまとめは8時から昼まで", () => {
    expect(morningDue(jst("24T07:59"))).toBeNull();
    expect(morningDue(jst("24T08:00"))).toEqual(jst("24T08:00"));
    expect(morningDue(jst("24T11:59"))).toEqual(jst("24T08:00"));
    expect(morningDue(jst("24T12:00"))).toBeNull();
    expect(morningDue(jst("24T00:30"))).toBeNull();
  });

  it("まとめの文。何もなければ送らない", () => {
    expect(morningText(none)).toBeNull();
    expect(morningText({ ...none, consult: 2, direct: 1, event: 1 })?.body).toBe("相談が3件、イベントの申し込みが1件届いています");
  });

  it("通知の文は決まった文だけで、名前を入れるところがない", () => {
    for (const t of Object.values(NOW_TEXT)) expect(t.title + t.body).not.toMatch(/さん/);
  });

  it("送り先は、ブラウザ各社のものだけ", () => {
    expect(isPushEndpoint("https://web.push.apple.com/abc")).toBe(true);
    expect(isPushEndpoint("https://fcm.googleapis.com/fcm/send/abc")).toBe(true);
    for (const bad of ["http://web.push.apple.com/a", "https://localhost/a", "https://fcm.googleapis.com.evil.test/a", "https://fcm.googleapis.com:8443/a", "https://10.0.0.1/a", "x"]) {
      expect(isPushEndpoint(bad)).toBe(false);
    }
  });

  it("どのくらい前か", () => {
    const at = day.getTime();
    expect([jst("24T15:00"), jst("24T14:20"), jst("24T01:00"), jst("23T20:00"), jst("23T10:00"), jst("12T10:00")].map((d) => agoLabel(d, at))).toEqual(["いま", "40分前", "14時間前", "19時間前", "きのう", "12日前"]);
  });
});
