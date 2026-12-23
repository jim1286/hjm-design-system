import { expect, it } from "vitest";
import { HELD_TEXT_APPLY_MS, wasMadeOnHeldText } from "../src/internal/held-text.js";

const late = (text: string, value: string, next: string, at: number) => wasMadeOnHeldText({ text, from: 1000, until: 2000 }, value, next, at);

it("refuses every change made before the held text was cleared, whatever it did", () => {
  for (const [text, next] of [["안녕", "안녕하"], ["안녕", "안녀"], ["teh", "the "], ["안녕", ""]] as const)
    expect(late(text, "", next, 2000), `${text} → ${next}`).toBe(true);
});

it("goes by the text only while the clear may still be on its way to the screen", () => {
  const soon = 2000 + HELD_TEXT_APPLY_MS;
  for (const [text, next] of [["안녕", "안녕하"], ["안녕하", "안녕"], ["teh", "the "]] as const)
    expect(late(text, "", next, soon), `${text} → ${next}`).toBe(true);
  // One key on the new value, also a letter the old text had.
  for (const [text, value, next] of [["안녕", "", "ㅇ"], ["ㅋㅋ", "", "ㅋ"], ["👍", "👍👍👍", "👍👍"], ["고친 글", "쓰던 글", "쓰던 글이"]] as const)
    expect(late(text, value, next, soon), `${text} → ${next}`).toBe(false);
});

it("never refuses anything later, nor on a clock that is not the hold's", () => {
  for (const [text, value, next] of [["확인", "", "확인했습니다"], ["👍", "", "👍🏽"], ["👍", "👍👍👍", "👍👍"]] as const) {
    expect(late(text, value, next, 2001 + HELD_TEXT_APPLY_MS), next).toBe(false);
    expect(late(text, value, next, 5), next).toBe(false);
  }
  expect(wasMadeOnHeldText({ text: "안녕", from: 1000, until: null }, "안녕", "안녕하", 1500)).toBe(false);
});
