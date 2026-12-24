import type { ReactNode } from "react";

/**
 * Lets a label keep its longest word beside other content while an unbroken address still breaks anywhere.
 *
 * CSS knows only one minimum: `overflow-wrap: anywhere` makes it one letter, so a label in a row stood one letter wide,
 * and `break-word` makes it the whole address, which pushed a 320 screen to 377 through a grid or a row (2026-12-24
 * review). `[data-hjm-words]::before` in styles.css is the text once more, hidden and without height, whose longest word
 * gives the minimum up to 6em. The browser measures it, so a short label is never wider than it is drawn, in any script.
 *
 * Only a string or a number breaks anywhere. How a node is drawn is not in its props (tabular figures, letter spacing, a
 * product's CSS for `a`), and a copy guessed from them broke prices and names, so it gets the empty value: `break-word` and
 * its own words. A product that puts an address in one sets `overflow-wrap` there.
 */
export function wordFloor(label: ReactNode): { "data-hjm-words"?: string } {
  if (typeof label === "string" || typeof label === "number") return label === "" ? {} : { "data-hjm-words": String(label) };
  return label !== null && typeof label === "object" ? { "data-hjm-words": "" } : {};
}
