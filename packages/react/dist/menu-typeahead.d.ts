export type MenuSearchState = Readonly<{
    value: string;
    time: number;
}>;
export type MenuSearchItem = Readonly<{
    textValue: string;
    disabled?: boolean;
}>;
/**
 * The text a letter searches for: letters typed in a row make one prefix, and the same letter again asks for the next match
 * instead of a doubled one. Menus, Select and Tree share it. The letters stay as typed: which capitals are the same letter
 * is the locale's question (Turkish I and İ), so it is left to the collator here and in `getCollectionTypeaheadMatch`.
 */
export declare function resolveTypeaheadQuery(key: string, previous: MenuSearchState, now: number, locale?: string | readonly string[]): Readonly<{
    state: MenuSearchState;
    query: string;
}>;
export declare function resolveMenuTypeahead(items: readonly MenuSearchItem[], currentIndex: number, key: string, previous: MenuSearchState, now: number): Readonly<{
    state: MenuSearchState;
    index: number | undefined;
}>;
//# sourceMappingURL=menu-typeahead.d.ts.map