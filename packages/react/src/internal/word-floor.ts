import { Fragment, isValidElement, type CSSProperties, type ReactNode } from "react";

type WordFloor = Readonly<{ "data-hjm-words"?: string; style?: CSSProperties }>;
export type DrawnType = Readonly<{ size?: string | undefined; weight?: string | undefined; family?: string | undefined }>;
type Props = Readonly<{ as?: unknown; children?: ReactNode; className?: unknown; hidden?: unknown; dangerouslySetInnerHTML?: unknown; style?: Readonly<Record<string, unknown>>; layoutStyle?: unknown }>;

/** Elements that only run on in the line, or stand as one block below another, in the label's own type. */
const flowing = /^(a|b|br|div|em|i|p|small|span|strong|u|wbr)$/;
const plainStyle = /^(color|fontSize|fontWeight|textDecoration\w*)$/;
const weightNames: Readonly<Record<string, string>> = { normal: "400", bold: "700" };
/** Only what `max()` in styles.css can compare; null for a value whose drawn size is not known here. */
const sizeOf = (value: unknown) => typeof value === "number" ? `${value}px` : typeof value === "string" && /^[\d.]+(px|rem)$/.test(value) ? value : null;
/** What a browser draws `<b>` in: `bolder`, 700 on a lighter weight and 900 from 600 up, as in a selected label. */
const bolder = (weight: string | undefined) => weight === undefined ? "bolder" : weight === "bolder" ? "900" : `clamp(700, (${weight} - 599) * 1000, 900)`;
const weightOf = (value: unknown) => /^\d+$/.test(String(value)) ? String(value) : weightNames[String(value)] ?? null;

/**
 * The type an HJM component draws its children in: null when it draws no text, undefined when these props draw more than one
 * run of it. Each component adds itself beside its definition, so a label does not bring them all into its bundle.
 */
export const drawnType = new WeakMap<object, null | ((props: never) => DrawnType | undefined)>();
export const typeVariable = (variant: string, part: "size" | "weight") => `--hjm-type-${variant.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}-${part}`;

/**
 * Lets a label keep its longest word beside other content while an unbroken address still breaks anywhere.
 *
 * CSS knows only one minimum: `overflow-wrap: anywhere` makes it one letter, so a label in a row stood one letter wide,
 * and `break-word` makes it the whole address, which pushed a 320 screen to 377 through a grid or a row (2026-12-24
 * review). `[data-hjm-words]::before` in styles.css is the text once more, hidden and without height, whose longest word
 * gives the minimum up to 6em of its own type. The browser measures it, so a short label is never wider than it is drawn, in any script.
 *
 * Only what is certain is read: strings, arrays and fragments, the HJM components registered here, and elements with no class
 * and no style but type and colour. The copy is one run of text in one type, so it cannot stand for two cells, hidden or
 * enlarged text, or a product component, whose children may be a translation key (2026-12-24 review: a price in a flex label
 * broke into 119,/000/won). One such part leaves the whole label unread: the empty value, `break-word` and its own words.
 */
export function wordFloor(label: ReactNode): WordFloor {
  let text = "", unread = false;
  const sizes = new Set<string | undefined>(), weights = new Set<string | undefined>(), families = new Set<string | undefined>();
  const read = (node: ReactNode, type: DrawnType): void => {
    if (node == null || typeof node === "boolean") return;
    if (typeof node === "string" || typeof node === "number" || typeof node === "bigint") {
      text += node;
      if (String(node).trim()) { sizes.add(type.size); weights.add(type.weight); families.add(type.family); }
      return;
    }
    if (Array.isArray(node)) { for (const child of node) read(child, type); return; }
    if (!isValidElement<Props>(node)) { unread = true; return; }
    const { props, type: component } = node;
    if (component === Fragment) { read(props.children, type); return; }
    const drawn = typeof component === "string" ? flowing.test(component) ? {} : undefined : drawnType.get(component);
    if (drawn === null) return;
    const own = typeof drawn === "function" ? drawn(props as never) : drawn, style = props.style ?? {};
    const size = style.fontSize === undefined ? own?.size ?? type.size : sizeOf(style.fontSize);
    const weight = style.fontWeight === undefined ? own?.weight ?? (component === "b" || component === "strong" ? bolder(type.weight) : type.weight) : weightOf(style.fontWeight);
    if (!own || size === null || weight === null || props.className || props.hidden || props.layoutStyle || props.dangerouslySetInnerHTML
      || !Object.keys(style).every(key => plainStyle.test(key))) { unread = true; return; }
    const host = typeof component === "string" ? component : props.as, edge = /^(br|div|p|wbr)$/.test(String(host)) ? " " : "";
    text += edge;
    read(props.children, { size, weight, family: own.family ?? type.family });
    text += edge;
  };
  read(label, {});
  if (unread || families.size > 1) return { "data-hjm-words": "" };
  if (!text.trim()) return {};
  // Only what differs from the label: its own type is 1em and, once selected, semibold.
  const style: Record<string, string> = {};
  if ([...sizes].some(Boolean)) style["--hjm-words-size"] = `max(${[...sizes].map(size => size ?? "1em").join(", ")})`;
  if ([...weights].some(Boolean)) {
    // The copy stands in the label, so `bolder` is the same weight there; max() needs a number, the selected label's.
    style["--hjm-words-weight"] = [...weights].every(weight => weight === undefined || weight === "bolder") ? "bolder"
      : `max(${[...weights].map(weight => weight === "bolder" ? "900" : weight ?? "var(--hjm-font-weight-semibold)").join(", ")})`;
    // Bold is up to 8% wider, and a word that just fits 6em in the regular weight lost its last letter there.
    style["--hjm-words-cap"] = "6.5em";
  }
  const [family] = families;
  if (family) style["--hjm-words-family"] = family;
  return { "data-hjm-words": text, ...(Object.keys(style).length ? { style: style as CSSProperties } : {}) };
}
