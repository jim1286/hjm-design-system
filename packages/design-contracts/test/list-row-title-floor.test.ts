import { expect, it } from "vitest";
import { resolveListRowTitleFloor } from "../src/component-recipes.js";

it("keeps a floor under the title that never exceeds its own width and stops at five syllables", () => {
  expect(resolveListRowTitleFloor("홈")).toBeLessThan(1);
  expect(resolveListRowTitleFloor("Wi-Fi")).toBeLessThan(2.2);
  expect(resolveListRowTitleFloor("iiii")).toBeLessThan(0.9);
  expect(resolveListRowTitleFloor("결제 수단과 청구 주소")).toBe(5);
});

it("leaves a title that is not plain text without a floor", () => {
  expect(resolveListRowTitleFloor(undefined)).toBe(0);
  expect(resolveListRowTitleFloor({})).toBe(0);
});

it("counts what is drawn, not code points", () => {
  expect(resolveListRowTitleFloor("👨‍👩‍👧‍👦")).toBe(0.85);
  expect(resolveListRowTitleFloor("👍🏽")).toBe(0.85);
  expect(resolveListRowTitleFloor("🇰🇷")).toBe(0.85);
  expect(resolveListRowTitleFloor("🇰🇷🇯🇵")).toBe(1.7);
  expect(resolveListRowTitleFloor("계약서".normalize("NFD"))).toBe(resolveListRowTitleFloor("계약서"));
  expect(resolveListRowTitleFloor("Địa chỉ")).toBeLessThan(2.9);
  expect(resolveListRowTitleFloor("It’s")).toBeLessThan(1.3);
});

// The upper bound is the narrowest width measured in Chromium with the system fonts, Arial and Times (2026-12-24).
it.each([
  ["อีเมล", 1.4, 2.11], ["हिन्दी", 0.8, 1.76], ["सेटिंग्स", 1.3, 2.2], ["العنوان", 1.4, 2.22], ["اللّٰه", 0.7, 0.79],
  ["הגדרות", 1.9, 2.47], ["Հասցե", 1.9, 3.01], ["ელფოსტა", 2.7, 4.57], ["ស្រី", 0.3, 1],
])("keeps more than a letter or two of %s and stays under its width", (title, least, width) => {
  expect(resolveListRowTitleFloor(title)).toBeGreaterThan(least);
  expect(resolveListRowTitleFloor(title)).toBeLessThanOrEqual(width);
});
