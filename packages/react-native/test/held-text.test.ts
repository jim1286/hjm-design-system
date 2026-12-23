import { expect, it } from "vitest";
import { continuesText } from "../src/internal/held-text.js";

it("sees a held text typed on, also in the syllable still being composed", () => {
  for (const [from, next] of [["안녕", "안녕하"], ["안녕ㅎ", "안녕하"], ["안녕하", "안녕한"], ["안녕한", "안녕하나"], ["닭", "달가"], ["보내요", "꼭 보내요"], ["ok", "okay"]] as const)
    expect(continuesText(from, next), `${from} → ${next}`).toBe(true);
});

it("leaves a new message alone, also one that starts like the old", () => {
  for (const [from, next] of [["안녕", "ㅇ"], ["안녕", "네"], ["ㅋㅋ", "ㅋ"], ["ㅋ", "ㅋ"], ["가", "나"], ["안녕", ""], ["", "안"]] as const)
    expect(continuesText(from, next), `${from} → ${next}`).toBe(false);
});
