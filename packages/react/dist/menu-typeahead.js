import { getCollectionTypeaheadMatch } from "@hjmds/design-contracts/components/collection";
// The base Menu used 500ms; alternate presentations drifted to 600/700ms and
// searched DOM decorations. Share the base policy instead of changing each host.
const menuSearchResetMs = 500;
/**
 * The text a letter searches for: letters typed in a row make one prefix, and the same letter again asks for the next match
 * instead of a doubled one. Menus, Select and Tree share it. The letters stay as typed: which capitals are the same letter
 * is the locale's question (Turkish I and İ), so it is left to the collator here and in `getCollectionTypeaheadMatch`.
 */
export function resolveTypeaheadQuery(key, previous, now, locale) {
    const prefix = now - previous.time < menuSearchResetMs ? previous.value : "";
    const value = `${prefix}${key}`;
    const collator = new Intl.Collator(locale, { usage: "search", sensitivity: "base" });
    const repeated = Array.from(value).every((letter) => collator.compare(letter, key) === 0);
    return { state: { value, time: now }, query: repeated ? key : value };
}
export function resolveMenuTypeahead(items, currentIndex, key, previous, now) {
    const { state, query } = resolveTypeaheadQuery(key, previous, now);
    const named = items.flatMap(({ textValue, disabled = false }, index) => textValue.trim() ? [{ id: `${index}`, label: textValue, textValue, disabled }] : []);
    const match = getCollectionTypeaheadMatch({ items: named }, query, { startsAfterKey: `${currentIndex}` });
    return { state, index: match === undefined ? undefined : Number(match) };
}
//# sourceMappingURL=menu-typeahead.js.map