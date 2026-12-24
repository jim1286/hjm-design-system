import { Fragment, isValidElement, type ReactNode } from "react";

/** The text of a label drawn in the label's own type, or null when an element or a component draws part of it. */
function ownText(label: ReactNode): string | null {
  if (label == null || typeof label === "boolean") return "";
  if (typeof label === "string" || typeof label === "number" || typeof label === "bigint") return String(label);
  if (Array.isArray(label)) {
    const parts = label.map(ownText);
    return parts.includes(null) ? null : parts.join("");
  }
  return isValidElement<{ children?: ReactNode }>(label) && label.type === Fragment ? ownText(label.props.children) : null;
}

/**
 * Lets a label keep its longest word beside other content while an unbroken address still breaks anywhere.
 *
 * CSS knows only one minimum: `overflow-wrap: anywhere` makes it one letter, so a label in a row stood one letter wide,
 * and `break-word` makes it the whole address, which pushed a 320 screen to 377 through a grid or a row (2026-12-24
 * review). `[data-hjm-words]::before` in styles.css is the text once more, hidden and without height, whose longest word
 * gives the minimum up to 6em. The browser measures it, so a short label is never wider than it is drawn, in any script.
 *
 * The copy has only the label's own type, so an element or a component leaves the whole label unread: the empty value,
 * `break-word` and its own words. How it is drawn is not in its props (tabular figures, letter spacing, a product's CSS for
 * `a`), and a copy guessed from them broke prices and names (2026-12-24 review). A product that puts an address in one sets
 * `overflow-wrap` there.
 */
export function wordFloor(label: ReactNode): { "data-hjm-words"?: string } {
  const text = ownText(label);
  return text === null ? { "data-hjm-words": "" } : text.trim() ? { "data-hjm-words": text } : {};
}
