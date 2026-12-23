import { expect } from "vitest";

/** What closing promises at once, while the surface is still finishing its exit: no focus, no name, no clicks. */
export function expectLeaving(surface: Element | null) {
  if (surface === null) return;
  expect((surface as HTMLElement).inert).toBe(true);
  expect(surface.getAttribute("aria-hidden")).toBe("true");
  expect(surface.hasAttribute("aria-modal")).toBe(false);
}

/** Leaving at once, then gone once the exit has played. */
export async function expectDismissed(selector: string, root: ParentNode = document) {
  for (const surface of root.querySelectorAll(selector)) expectLeaving(surface);
  await expect.poll(() => root.querySelector(selector)).toBeNull();
}

/** Finite animations of a surface: a spinner inside it never ends. */
export const phasesOf = (surface: Element) => surface.getAnimations().filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity);
export const movesOf = (surface: Element) => phasesOf(surface).filter(animation => animation.effect instanceof KeyframeEffect
  && animation.effect.getKeyframes().some(frame => frame.transform !== undefined && frame.transform !== "none"));

/** Measure an overlay where it rests, not part-way through its entrance. */
export async function settled(surface: Element) {
  await Promise.all(phasesOf(surface).map(animation => animation.finished.catch(() => undefined)));
}
