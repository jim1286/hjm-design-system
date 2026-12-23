import { getCollectionTypeaheadMatch } from "@hjmds/design-contracts/components/collection";

export type MenuSearchState = Readonly<{ value: string; time: number }>;
export type MenuSearchItem = Readonly<{ textValue: string; disabled?: boolean }>;

// The base Menu used 500ms; alternate presentations drifted to 600/700ms and
// searched DOM decorations. Share the base policy instead of changing each host.
const menuSearchResetMs = 500;

/**
 * The text a letter searches for: letters typed in a row make one prefix, and the same letter again asks for the next match
 * instead of a doubled one. Menus, Select and Tree share it. The letters stay as typed: which capitals are the same letter
 * is the locale's question (Turkish I and İ), so it is left to the collator here and in `getCollectionTypeaheadMatch`.
 */
export function resolveTypeaheadQuery(key: string, previous: MenuSearchState, now: number, locale?: string | readonly string[]): Readonly<{ state: MenuSearchState; query: string }> {
  const prefix = now - previous.time < menuSearchResetMs ? previous.value : "";
  const value = `${prefix}${key}`;
  const collator = new Intl.Collator(locale, { usage: "search", sensitivity: "base" });
  const repeated = Array.from(value).every((letter) => collator.compare(letter, key) === 0);
  return { state: { value, time: now }, query: repeated ? key : value };
}

export function resolveMenuTypeahead(
  items: readonly MenuSearchItem[],
  currentIndex: number,
  key: string,
  previous: MenuSearchState,
  now: number,
): Readonly<{ state: MenuSearchState; index: number | undefined }> {
  const { state, query } = resolveTypeaheadQuery(key, previous, now);
  const named = items.flatMap(({ textValue, disabled = false }, index) => textValue.trim() ? [{ id: `${index}`, label: textValue, textValue, disabled }] : []);
  const match = getCollectionTypeaheadMatch({ items: named }, query, { startsAfterKey: `${currentIndex}` });
  return { state, index: match === undefined ? undefined : Number(match) };
}
