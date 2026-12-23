type Modifiers = Readonly<{ altKey: boolean; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; key: string }>;

/**
 * An arrow, Home, End or letter held with Alt, Ctrl or ⌘ is the browser's or the system's: Alt+← and ⌘← go back, ⌘↓ goes
 * to the end of the page, ⌥↑ moves the caret. A component that moves by the plain key leaves these alone, `preventDefault`
 * included; a native range is the exception, see `holdRangeOnChord`. Enter, Space, Escape and Tab are not asked about here.
 */
export function isBrowserChord(event: Modifiers): boolean {
  return event.altKey || event.ctrlKey || event.metaKey;
}

/** The same question for a list driven from a text field, where Shift with a movement key selects what was typed. */
export function isTextChord(event: Modifiers): boolean {
  return event.shiftKey || isBrowserChord(event);
}

/** Alt+↓ and Alt+↑ are how Windows opens a drop-down from its closed control, so there they are the control's own. */
export function isDropDownChord(event: Modifiers): boolean {
  return event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && (event.key === "ArrowDown" || event.key === "ArrowUp");
}

const rangeKeys = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]);

/**
 * Whether a chord was pressed on an `<input type="range">`. The browser moves a native range by these keys whatever is held
 * with them, so leaving the chord alone would change the value (by 1% of the range with `step="any"`) instead of going back.
 */
export function holdRangeOnChord(event: Modifiers & { preventDefault(): void }): boolean {
  if (!isBrowserChord(event)) return false;
  if (rangeKeys.has(event.key)) event.preventDefault();
  return true;
}
