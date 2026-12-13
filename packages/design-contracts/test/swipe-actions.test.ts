import { describe, expect, it } from "vitest";
import {
  resolveSwipeActionsOffset,
  resolveSwipeActionsRelease,
  resolveSwipeActionsTileTone,
  resolveSwipeActionsTileWidths,
  swipeActionsBehavior,
  swipeActionsRecipe,
  swipeActionsReveal,
  validateActions,
} from "../src/swipe-actions.js";
import { validateActions as adapterValidateActions } from "../src/interaction-adapters.js";
import { control, motion, spacing } from "../src/foundations.js";
import { semanticColors } from "../src/semantic-colors.js";

describe("SwipeActions release (design 2 §2)", () => {
  it("opens from position alone: 40% of the panel", () => {
    expect(resolveSwipeActionsRelease(-63, 160)).toBe("closed");
    expect(resolveSwipeActionsRelease(-65, 160)).toBe("open");
    // The signature has no velocity: a flick that stops short stays closed whatever its speed.
    expect(resolveSwipeActionsRelease.length).toBe(2);
    expect(resolveSwipeActionsRelease(-200, 0)).toBe("closed");
  });

  it("does not move a closed row toward the closed side and resists past the open position", () => {
    expect(resolveSwipeActionsOffset(0, 30, 160)).toBe(0);
    expect(resolveSwipeActionsOffset(0, -100, 160)).toBe(-100);
    // Open row: closing is 1:1, opening further is a quarter.
    expect(resolveSwipeActionsOffset(-160, 60, 160)).toBe(-100);
    expect(resolveSwipeActionsOffset(-160, -40, 160)).toBe(-170);
    // A drag caught in the resisted zone resumes under the finger.
    expect(resolveSwipeActionsOffset(-170, 0, 160)).toBeCloseTo(-170);
    expect(resolveSwipeActionsOffset(0, -100, 0)).toBe(0);
  });

  it("reveals the tiles by progress toward the threshold and arms past it", () => {
    expect(swipeActionsReveal(0, 160)).toEqual({ opacity: 0, scale: swipeActionsBehavior.revealScale, armed: false });
    const half = swipeActionsReveal(-32, 160);
    expect(half.opacity).toBeCloseTo(0.5);
    expect(half.scale).toBeCloseTo(0.925);
    expect(half.armed).toBe(false);
    expect(swipeActionsReveal(-64, 160)).toEqual({ opacity: 1, scale: 1, armed: false });
    expect(swipeActionsReveal(-65, 160)).toEqual({ opacity: 1, scale: 1, armed: true });
  });
});

describe("SwipeActions recipe", () => {
  it("sizes tiles from their labels and shrinks them together past 60% of the row", () => {
    const min = control.minTouchTarget + spacing.md * 2;
    expect(swipeActionsRecipe.tile.minWidth).toBe(76);
    expect(resolveSwipeActionsTileWidths([20, 60], 400)).toEqual([min, 60 + spacing.md * 2]);
    // 76 + 156 = 232 > 0.6 × 300 = 180: both shrink by 180 / 232.
    const shrunk = resolveSwipeActionsTileWidths([20, 124], 300);
    expect(shrunk).toEqual([Math.floor((76 * 180) / 232), Math.floor((156 * 180) / 232)]);
    expect(shrunk.reduce((sum, width) => sum + width, 0)).toBeLessThanOrEqual(180);
  });

  it("paints danger tiles with the danger button roles and the rest with the brand tint", () => {
    expect(resolveSwipeActionsTileTone("danger")).toBe(swipeActionsRecipe.tones.danger);
    expect(resolveSwipeActionsTileTone(undefined)).toEqual({ background: semanticColors.surface.brand, content: semanticColors.content.primary });
  });

  it("keeps its motion on the tokens and re-exports the row action validation", () => {
    expect(swipeActionsBehavior.open).toEqual({ duration: motion.normal, easing: "standard" });
    expect(swipeActionsBehavior.close).toEqual({ duration: motion.fast, easing: "exit" });
    expect(validateActions).toBe(adapterValidateActions);
  });
});
