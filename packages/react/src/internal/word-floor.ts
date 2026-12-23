import type { ReactNode } from "react";

/**
 * Lets a short text keep its longest word beside other content while an unbroken address still breaks anywhere.
 *
 * CSS knows only one minimum: `overflow-wrap: anywhere` makes it one letter, so a label in a row stood one letter wide,
 * and `break-word` makes it the whole address, which pushed a 320 screen to 377 through a grid or a row (2026-12-24
 * review). `[data-hjm-words]::before` in styles.css is the text once more, hidden and without height, whose longest word
 * gives the minimum up to 6em. The browser measures it, so a short label is never wider than it is drawn, in any script.
 * Only these texts break anywhere: a node cannot be copied, so it keeps `break-word` and its own words, and a product that
 * puts an address in one sets `overflow-wrap` there.
 */
export function wordFloor(text: ReactNode): { "data-hjm-words"?: string } {
  return typeof text === "string" || typeof text === "number" ? { "data-hjm-words": String(text) } : {};
}
