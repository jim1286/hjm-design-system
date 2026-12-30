import { expect, it } from "vitest";
import { nextTouchPickerNumber, pickTouchPickerResult, resolveTouchPickerRing, touchPickerMinimum, validateTouchPicker } from "../src/touch-picker.js";

it("gives the lowest free number until the pad is full", () => {
  expect(nextTouchPickerNumber([])).toBe(1);
  expect(nextTouchPickerNumber([1, 3])).toBe(2);
  expect(nextTouchPickerNumber([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])).toBeNull();
});

it("picks every finger equally often", () => {
  const picked = [0, 0.33, 0.34, 0.66, 0.67, 0.999, 1].map((value) => pickTouchPickerResult([2, 5, 9], "one", 2, () => value));
  expect(picked.map((result) => result.mode === "one" && result.picked[0])).toEqual([2, 2, 5, 5, 9, 9, 9]);
});

it("splits everyone into teams whose sizes differ by one at most", () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let round = 0; round < 50; round += 1) {
    const result = pickTouchPickerResult([1, 2, 3, 4, 5, 6, 7], "teams", 3, random);
    if (result.mode !== "teams") throw new Error("teams expected");
    expect(result.teams.map((team) => team.length)).toEqual([3, 2, 2]);
    expect(result.teams.flat().sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
  }
  expect([touchPickerMinimum("one", 4), touchPickerMinimum("teams", 2), touchPickerMinimum("teams", 4)]).toEqual([2, 2, 4]);
});

it("tells the chosen from the others by more than colour", () => {
  const one = { mode: "one", picked: [2] } as const, teams = { mode: "teams", teams: [[1, 3], [2]] } as const;
  expect(resolveTouchPickerRing(2, null)).toEqual({ ring: "waiting", tone: "category2", text: "2" });
  expect([resolveTouchPickerRing(2, one).ring, resolveTouchPickerRing(1, one).ring]).toEqual(["chosen", "rest"]);
  expect(resolveTouchPickerRing(3, teams)).toEqual({ ring: "chosen", tone: "category1", text: "A 3" });
  expect(resolveTouchPickerRing(2, teams)).toEqual({ ring: "chosen", tone: "category2", text: "B 2" });
});

it("refuses a team count or a wait it cannot use", () => {
  for (const teams of [1, 6, 2.5]) expect(() => validateTouchPicker({ label: "판", teams, settleMs: 1500 })).toThrow(RangeError);
  expect(() => validateTouchPicker({ label: "판", teams: 2, settleMs: 0 })).toThrow(RangeError);
  expect(() => validateTouchPicker({ label: "", teams: 2, settleMs: 1500 })).toThrow(TypeError);
});
