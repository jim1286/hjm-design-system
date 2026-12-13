import { expect, it } from "vitest";
import { flipCardRecipe, resolveFlipCardAngle, resolveFlipCardFaceFrame, validateFlipCard } from "../src/flip-card.js";

const valid = { label: "Card", faceLabels: { front: "Question", back: "Answer" }, pressToFlip: true, flipHint: "Turns the card", sizing: "tallest", axis: "horizontal" } as const;

it("rests the front at 0° and the back at 180°", () => {
  expect(resolveFlipCardAngle("front")).toBe(0);
  expect(resolveFlipCardAngle("back")).toBe(180);
  expect(() => resolveFlipCardAngle("side" as never)).toThrow(TypeError);
});

it("shows exactly one face on each side of the half-turn", () => {
  for (const angle of [0, 45, 89, 90, 135, 180]) {
    const front = resolveFlipCardFaceFrame(angle, "front"), back = resolveFlipCardFaceFrame(angle, "back");
    expect(front.opacity + back.opacity).toBe(1);
    expect(back.rotate - front.rotate).toBe(180);
    expect(front.opacity).toBe(angle < flipCardRecipe.switchAngle ? 1 : 0);
  }
  expect(resolveFlipCardFaceFrame(400, "back").rotate).toBe(360);
});

it("requires names, a hint for a pressable card and a ratio for ratio sizing", () => {
  expect(() => validateFlipCard(valid)).not.toThrow();
  expect(() => validateFlipCard({ ...valid, label: "" })).toThrow(TypeError);
  expect(() => validateFlipCard({ ...valid, faceLabels: { front: "Q", back: " " } })).toThrow(TypeError);
  expect(() => validateFlipCard({ ...valid, flipHint: "" })).toThrow(/flipHint/);
  expect(() => validateFlipCard({ ...valid, pressToFlip: false, flipHint: "" })).not.toThrow();
  expect(() => validateFlipCard({ ...valid, sizing: "ratio" })).toThrow(/aspectRatio/);
  expect(() => validateFlipCard({ ...valid, sizing: "ratio", aspectRatio: -1 })).toThrow(RangeError);
  expect(() => validateFlipCard({ ...valid, sizing: "ratio", aspectRatio: "portrait" })).not.toThrow();
});
