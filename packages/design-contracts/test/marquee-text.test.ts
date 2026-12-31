import { expect, it } from "vitest";
import { marqueeTextRecipe, resolveMarqueePass } from "../src/marquee-text.js";

it("moves only a line that does not fit, by its width and the gap", () => {
  expect(resolveMarqueePass(100, 100)).toBeNull();
  expect(resolveMarqueePass(0, 200)).toBeNull();
  expect(resolveMarqueePass(300, 200)).toEqual({ distance: 300 + marqueeTextRecipe.gap, duration: 11_067 });
  expect(() => resolveMarqueePass(300, 200, 0)).toThrow(RangeError);
});
