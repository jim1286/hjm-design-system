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
export declare const HELD_TEXT_APPLY_MS = 100;
/**
 * Whether a change was made on the held text, and only reported after the value had moved on. `at` is the event's
 * timeStamp. React Native 0.88 stamps it where the change happens, on the UI thread (iOS `EventEmitter::dispatchEvent`
 * with `HighResTimeStamp::now()`, Android `SystemClock.uptimeMillis()`), on the clock `performance.now()` reads.
 * The text decides only while the new value may still be on its way to the screen: what one key makes of the new value is
 * new, and otherwise a change that keeps part of the held text was made on it.
 */
export declare function wasMadeOnHeldText(held: HeldText, value: string, next: string, at: number): boolean;
//# sourceMappingURL=held-text.d.ts.map