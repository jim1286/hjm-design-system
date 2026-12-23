/** A field held for a send. Times are in ms on the `performance.now()` clock. */
export type HeldText = {
  /** What the field held. */
  text: string;
  /** When the hold began. */
  from: number;
  /** When the held text was last asked to leave the native editor; null while it is still the value. */
  until: number | null;
};

/**
 * How long after React commits a new text the native editor can still show the old one. The commit is applied in the UI
 * thread's next frame or two (17-33ms at 60Hz); 100ms leaves room for a few dropped frames. React Native reports nothing
 * when a text it set is applied, so this last stretch has no exact end. Beyond it nothing is ever refused.
 */
export const HELD_TEXT_APPLY_MS = 100;

/** Letters `next` shares with `from` at its two ends, and what was taken out and put in between. */
function compare(from: string, next: string) {
  const a = [...from], b = [...next], shorter = Math.min(a.length, b.length);
  let start = 0, end = 0;
  while (start < shorter && a[start] === b[start]) start++;
  while (end < shorter - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  const kept = start + end;
  return { kept, removed: a.length - kept, added: b.length - kept };
}

/**
 * Whether a change was made on the held text, and only reported after the value had moved on. `at` is the event's
 * timeStamp. React Native 0.88 stamps it where the change happens, on the UI thread (iOS `EventEmitter::dispatchEvent`
 * with `HighResTimeStamp::now()`, Android `SystemClock.uptimeMillis()`), on the clock `performance.now()` reads.
 * The text decides only while the new value may still be on its way to the screen: what one key makes of the new value is
 * new, and otherwise a change that keeps part of the held text was made on it.
 */
export function wasMadeOnHeldText(held: HeldText, value: string, next: string, at: number): boolean {
  // Written so that a missing or foreign time refuses nothing.
  if (held.until === null || !(at >= held.from && at <= held.until + HELD_TEXT_APPLY_MS)) return false;
  if (at <= held.until) return true;
  const key = compare(value, next);
  return (key.removed > 1 || key.added > 1) && compare(held.text, next).kept > 0;
}
