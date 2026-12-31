import { type ReactNode } from "react";
import { type TouchPickerMode, type TouchPickerResult } from "@hjmds/design-contracts/components/touch-picker";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { TouchPickerMode, TouchPickerResult };
export type TouchPickerProps = Readonly<{
    /** Accessible name of the pad. */
    label: string;
    /** `"one"` picks a finger, `"teams"` splits all of them. Default `"one"`. */
    mode?: TouchPickerMode;
    /** Teams of `mode="teams"`, 2 to 5. It waits for at least one finger a team. Default 2. */
    teams?: number;
    /** How long the fingers have to stay the same before a pick, in ms. Default 1,500. */
    settleMs?: number;
    /** 0 up to 1. Default Math.random; a test gives its own. */
    random?: () => number;
    /** Once a round. The rings stay until every finger of the round is up; then the pad starts over. */
    onPick: (result: TouchPickerResult) => void;
    /** The numbers on the pad whenever a finger joins or leaves before a pick, and when the pad starts over. */
    onFingersChange?: (numbers: readonly number[]) => void;
    /** Shown while no finger is down: what to do. */
    children?: ReactNode;
    /** Default `false`. Turning it on lets go of every finger. */
    disabled?: boolean;
    /** Canonical layout-only placement. `flex: 1` fills the screen. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * TouchPicker (beta): people each put a finger on the pad, a numbered ring follows every finger, and when nobody joins or
 * leaves for a moment one is picked or all are split into teams. It needs fingers on the glass: the product offers another
 * way to pick. It does not vibrate; the callbacks say when a product may.
 */
export declare function TouchPicker({ label, mode, teams, settleMs, random, onPick, onFingersChange, children, disabled, layoutStyle, }: TouchPickerProps): import("react").JSX.Element;
//# sourceMappingURL=touch-picker.d.ts.map