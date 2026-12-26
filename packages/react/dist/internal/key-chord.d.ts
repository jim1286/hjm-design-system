type Modifiers = Readonly<{
    altKey: boolean;
    ctrlKey: boolean;
    metaKey: boolean;
    shiftKey: boolean;
    key: string;
}>;
/**
 * An arrow, Home, End or letter held with Alt, Ctrl or ⌘ is the browser's or the system's: Alt+← and ⌘← go back, ⌘↓ goes
 * to the end of the page, ⌥↑ moves the caret. A component that moves by the plain key leaves these alone, `preventDefault`
 * included; a native range is the exception, see `holdRangeOnChord`. Enter, Space, Escape and Tab are not asked about here.
 */
export declare function isBrowserChord(event: Modifiers): boolean;
/** The same question for a list driven from a text field, where Shift with a movement key selects what was typed. */
export declare function isTextChord(event: Modifiers): boolean;
/** Alt+↓ and Alt+↑ are how Windows opens a drop-down from its closed control, so there they are the control's own. */
export declare function isDropDownChord(event: Modifiers): boolean;
/**
 * Whether a chord was pressed on an `<input type="range">`. The browser moves a native range by these keys whatever is held
 * with them, so leaving the chord alone would change the value (by 1% of the range with `step="any"`) instead of going back.
 */
export declare function holdRangeOnChord(event: Modifiers & {
    preventDefault(): void;
}): boolean;
export {};
//# sourceMappingURL=key-chord.d.ts.map