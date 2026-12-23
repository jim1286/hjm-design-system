export type MenuSearchState = Readonly<{ value: string; time: number }>;
export type MenuSearchItem = Readonly<{ textValue: string; disabled?: boolean }>;

// The base Menu used 500ms; alternate presentations drifted to 600/700ms and
// searched DOM decorations. Share the base policy instead of changing each host.
const menuSearchResetMs = 500;

/**
 * The text a letter searches for: letters typed in a row make one prefix, and the same letter again asks for the next match
 * instead of a doubled one. Menus, Select and Tree share it.
 */
export function resolveTypeaheadQuery(key: string, previous: MenuSearchState, now: number): Readonly<{ state: MenuSearchState; query: string }> {
  const prefix = now - previous.time < menuSearchResetMs ? previous.value : "";
  const value = `${prefix}${key}`.toLocaleLowerCase();
  return { state: { value, time: now }, query: new Set(value).size === 1 ? key.toLocaleLowerCase() : value };
}

export function resolveMenuTypeahead(
  items: readonly MenuSearchItem[],
  currentIndex: number,
  key: string,
  previous: MenuSearchState,
  now: number,
): Readonly<{ state: MenuSearchState; index: number | undefined }> {
  const { state, query } = resolveTypeaheadQuery(key, previous, now);
  // A longer prefix narrows the search, so the item it already stands on is asked first; one letter goes to the next match.
  const start = query.length > 1 && currentIndex >= 0 ? currentIndex : currentIndex + 1;
  for (let offset = 0; offset < items.length; offset += 1) {
    const index = (start + offset) % items.length;
    const item = items[index];
    if (item && !item.disabled && item.textValue.toLocaleLowerCase().startsWith(query)) {
      return { state, index };
    }
  }
  return { state, index: undefined };
}
