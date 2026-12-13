import { describe, expect, it } from "vitest";
import { motion } from "../src/foundations.js";
import {
  lockSwipeDeckAxis,
  resolveSwipeDeckOffset,
  resolveSwipeDeckRelease,
  swipeDeckBehavior,
  swipeDeckDirectionForKey,
  swipeDeckFlyTarget,
  swipeDeckHint,
  swipeDeckNextScale,
  swipeDeckRecipe,
  swipeDeckTilt,
  validateSwipeDeck,
} from "../src/swipe-deck.js";

const release = (input: Partial<Parameters<typeof resolveSwipeDeckRelease>[0]>) =>
  resolveSwipeDeckRelease({ axis: "x", dx: 0, dy: 0, vx: 0, vy: 0, width: 300, up: true, ...input });

describe("SwipeDeck contract", () => {
  it("locks the axis past 8px, toward the larger movement", () => {
    expect(lockSwipeDeckAxis(5, 5)).toBeNull();
    expect(lockSwipeDeckAxis(9, 3)).toBe("x");
    expect(lockSwipeDeckAxis(-3, -9)).toBe("y");
  });

  it("commits sideways by distance (28% of the width) or speed, and springs back otherwise", () => {
    expect(release({ dx: 84 })).toBeNull();
    expect(release({ dx: 85 })).toBe("right");
    expect(release({ dx: -85 })).toBe("left");
    expect(release({ dx: 10, vx: 0.51 })).toBe("right");
    expect(release({ dx: -10, vx: -0.51 })).toBe("left");
    expect(release({ axis: null, dx: 200 })).toBeNull();
  });

  it("commits up by distance or speed only when there is an up action; down never commits", () => {
    expect(release({ axis: "y", dy: -121 })).toBe("up");
    expect(release({ axis: "y", dy: -10, vy: -0.61 })).toBe("up");
    expect(release({ axis: "y", dy: -200, up: false })).toBeNull();
    expect(release({ axis: "y", dy: 400, vy: 3 })).toBeNull();
  });

  it("resists a direction without an action and follows the finger otherwise", () => {
    expect(resolveSwipeDeckOffset("x", 40, 30, false)).toEqual({ x: 40, y: 0 });
    expect(resolveSwipeDeckOffset("y", 5, -40, true)).toEqual({ x: 0, y: -40 });
    expect(resolveSwipeDeckOffset("y", 5, -40, false)).toEqual({ x: 0, y: -40 * swipeDeckBehavior.edgeResistance });
    expect(resolveSwipeDeckOffset("y", 5, 40, true)).toEqual({ x: 0, y: 40 * swipeDeckBehavior.edgeResistance });
    expect(resolveSwipeDeckOffset(null, 5, 4, true)).toEqual({ x: 0, y: 0 });
  });

  it("tilts within ±12° and grows the card behind from 0.94 to 1", () => {
    expect(swipeDeckTilt(75, 300)).toBe(6);
    expect(swipeDeckTilt(3000, 300)).toBe(12);
    expect(swipeDeckTilt(-3000, 300)).toBe(-12);
    expect(swipeDeckTilt(10, 0)).toBe(0);
    expect(swipeDeckNextScale(0, 0, 300)).toBe(0.94);
    expect(swipeDeckNextScale(84, 0, 300)).toBe(1);
  });

  it("shows the hint for the dragged direction, full at 22% and armed past the commit distance", () => {
    expect(swipeDeckHint("x", 33, 0, 300, true)).toEqual({ direction: "right", progress: 0.5, armed: false });
    expect(swipeDeckHint("x", -90, 0, 300, true)).toEqual({ direction: "left", progress: 1, armed: true });
    expect(swipeDeckHint("y", 0, -60, 300, true)).toEqual({ direction: "up", progress: 0.5, armed: false });
    expect(swipeDeckHint("y", 0, -60, 300, false)).toBeNull();
    expect(swipeDeckHint("y", 0, 60, 300, true)).toBeNull();
  });

  it("flies past the edge, and maps arrow keys", () => {
    expect(swipeDeckFlyTarget("right", 300, 400)).toEqual({ x: 450, y: 40, rotate: 18 });
    expect(swipeDeckFlyTarget("left", 300, 400)).toEqual({ x: -450, y: 40, rotate: -18 });
    expect(swipeDeckFlyTarget("up", 300, 400)).toEqual({ x: 0, y: -480, rotate: 0 });
    expect(swipeDeckDirectionForKey("ArrowLeft")).toBe("left");
    expect(swipeDeckDirectionForKey("ArrowUp")).toBe("up");
    expect(swipeDeckDirectionForKey("ArrowDown")).toBeNull();
  });

  it("rejects duplicate keys, unlabelled actions and half an undo", () => {
    const valid = { label: "Flyers", keys: ["a", "b"], actionLabels: ["Pass", "Save"], undo: { handler: false, label: false } };
    expect(() => validateSwipeDeck(valid)).not.toThrow();
    expect(() => validateSwipeDeck({ ...valid, label: " " })).toThrow(TypeError);
    expect(() => validateSwipeDeck({ ...valid, keys: ["a", "a"] })).toThrow(TypeError);
    expect(() => validateSwipeDeck({ ...valid, actionLabels: ["Pass", ""] })).toThrow(TypeError);
    expect(() => validateSwipeDeck({ ...valid, undo: { handler: true, label: false } })).toThrow(TypeError);
  });

  it("keeps the icon undo by default and lets text undo go without an icon", () => {
    const valid = { label: "Flyers", keys: ["a"], actionLabels: ["Pass", "Save"] };
    expect(swipeDeckRecipe.defaults.undoPresentation).toBe("icon");
    expect(swipeDeckRecipe.buttons.undo.text).toEqual({ size: "small", tone: "ghost" });
    expect(() => validateSwipeDeck({ ...valid, undo: { handler: true, label: true, presentation: "text", icon: false } })).not.toThrow();
    expect(() => validateSwipeDeck({ ...valid, undo: { handler: true, label: true, presentation: "text", icon: true } })).toThrow(/undoIcon/);
    expect(() => validateSwipeDeck({ ...valid, undo: { handler: true, label: true, presentation: "chip" as never } })).toThrow(/undoPresentation/);
  });
});

describe("SwipeDeck rest commits (design 2 §4)", () => {
  it("flies a card at rest longer than a swiped one, on the motion tokens", () => {
    expect(swipeDeckBehavior.flyFromRest.duration).toBeGreaterThan(swipeDeckBehavior.fly.duration);
    expect(swipeDeckBehavior.fly).toEqual({ duration: motion.normal, easing: "exit" });
    expect(swipeDeckBehavior.flyFromRest).toEqual({ duration: motion.slow, easing: "exit" });
    expect(swipeDeckBehavior.promote).toEqual({ duration: motion.normal, easing: "enter" });
    expect(swipeDeckBehavior.flyHintIn).toEqual({ duration: motion.fast, easing: "standard" });
  });
});
