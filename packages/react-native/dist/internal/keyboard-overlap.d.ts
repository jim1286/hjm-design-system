import { type KeyboardMetrics } from "react-native";
/**
 * How far a shown keyboard covers a host that ends at `hostBottom` (window space).
 *
 * On iOS `height` is the whole keyboard, so a host reaching below the screen is not lifted by more than it. On Android
 * React Native sends the height without the navigation bar (ReactRootView `checkForKeyboardEvents`: ime - systemBars),
 * while an edge-to-edge host runs under that bar: taken as a limit it left the footer short by the bar, its button cut by
 * the keyboard (2026-12-25 Spint, 24dp). There only the keyboard's top counts. A floating keyboard covers no edge and
 * is reported with a height of zero or less, its top at the bar.
 */
export declare function keyboardOverlap(keyboard: Pick<KeyboardMetrics, "height" | "screenY">, hostBottom: number): number;
//# sourceMappingURL=keyboard-overlap.d.ts.map