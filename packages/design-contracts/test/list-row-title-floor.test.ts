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
