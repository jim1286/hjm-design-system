import { Fragment, isValidElement, type CSSProperties, type ReactNode } from "react";

type WordFloor = Readonly<{ "data-hjm-words"?: string; style?: CSSProperties }>;
export type DrawnType = Readonly<{ size?: string | undefined; weight?: string | undefined }>;
type Props = Readonly<{ as?: unknown; children?: ReactNode; className?: unknown; hidden?: unknown; dangerouslySetInnerHTML?: unknown; style?: CSSProperties }>;

const blocks = /^(address|article|blockquote|dd|div|dl|dt|figure|h[1-6]|header|footer|li|ol|p|section|ul)$/;
const silent = /^(br|canvas|img|input|picture|svg|video|wbr)$/;
const heavy = /^(b|strong|h[1-6])$/;
const weightNames: Readonly<Record<string, string>> = { normal: "400", bold: "700", bolder: "700" };

/**
 * The type an HJM component draws its children in, or null when it draws no text. Each component adds itself beside its
 * definition, so a label does not bring them all into its bundle.
 */
export const drawnType = new WeakMap<object, null | ((props: never) => DrawnType)>();
export const typeVariable = (variant: string, part: "size" | "weight") => `--hjm-type-${variant.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}-${part}`;

/**
 * Lets a label keep its longest word beside other content while an unbroken address still breaks anywhere.
 *
 * CSS knows only one minimum: `overflow-wrap: anywhere` makes it one letter, so a label in a row stood one letter wide,
 * and `break-word` makes it the whole address, which pushed a 320 screen to 377 through a grid or a row (2026-12-24
 * review). `[data-hjm-words]::before` in styles.css is the text once more, hidden and without height, whose longest word
 * gives the minimum up to 6em. The browser measures it, so a short label is never wider than it is drawn, in any script.
 *
 * A node is read for the text it will draw, so `<Text>`, `<Link>` or a bold part follow a string's rule. Its largest type and
 * heaviest weight are copied too: a bold or title word is wider than the label's own and lost its last letters. A product
 * component that takes no children draws text nobody can read here; the empty value leaves such a label to its own words.
 */
export function wordFloor(label: ReactNode): WordFloor {
  let text = "", unread = false;
  const sizes = new Set<string | undefined>(), weights = new Set<string | undefined>();
  const read = (node: ReactNode, type: DrawnType): void => {
    if (node == null || typeof node === "boolean") return;
    if (typeof node === "string" || typeof node === "number" || typeof node === "bigint") {
      text += node;
      if (String(node).trim()) { sizes.add(type.size); weights.add(type.weight); }
    } else if (Array.isArray(node)) {
      for (const child of node) read(child, type);
    } else if (!isValidElement<Props>(node)) {
      unread = true;
    } else {
      const { props, type: component } = node, own = typeof component === "string" ? undefined : drawnType.get(component);
      const host = typeof component === "string" ? component : own && typeof props.as === "string" ? props.as : "";
      if (own === null || props.hidden || String(props.className).includes("hjm-visually-hidden")) return;
      if (silent.test(host)) { if (/br$/.test(host)) text += " "; return; }
      if (props.dangerouslySetInnerHTML || typeof props.children === "function" || (props.children == null && typeof component !== "string" && component !== Fragment && !own)) { unread = true; return; }
      const edge = blocks.test(host) ? " " : "";
      text += edge;
      const { fontSize, fontWeight } = props.style ?? {}, drawn = own?.(props as never);
      read(props.children, {
        size: fontSize === undefined ? drawn?.size ?? type.size : typeof fontSize === "number" ? `${fontSize}px` : fontSize,
        weight: fontWeight === undefined ? drawn?.weight ?? (heavy.test(host) ? "700" : type.weight) : weightNames[fontWeight] ?? String(fontWeight),
      });
      text += edge;
    }
  };
  read(label, {});
  if (unread) return { "data-hjm-words": "" };
  if (!text.trim()) return {};
  // Only what differs from the label: its own type is 1em and, once selected, semibold.
  const style: Record<string, string> = {};
  if ([...sizes].some(Boolean)) {
    style["--hjm-words-size"] = `max(${[...sizes].map(size => size ?? "1em").join(", ")})`;
    // The cap stays the label's 6em: a large word must not push a half-width column.
    style["--hjm-words-cap"] = "calc(6 * var(--hjm-type-body-size))";
  }
  if ([...weights].some(Boolean)) style["--hjm-words-weight"] = `max(${[...weights].map(weight => weight ?? "var(--hjm-font-weight-semibold)").join(", ")})`;
  return { "data-hjm-words": text, ...(Object.keys(style).length ? { style: style as CSSProperties } : {}) };
}
