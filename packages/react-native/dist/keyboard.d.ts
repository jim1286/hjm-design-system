import type { ComponentRef } from "react";
import { resolveKeyboardAvoidanceBehavior, type KeyboardAvoidanceDescriptor } from "@hjmds/design-contracts/components/native-platform";
import { type ReactNode, type RefObject } from "react";
import { View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollView, type StyleProp, type ViewStyle } from "react-native";
export type KeyboardAvoidingProps = KeyboardAvoidanceDescriptor & Readonly<{
    children: ReactNode;
    style?: StyleProp<ViewStyle>;
}>;
/**
 * Keeps bottom actions above the keyboard. Products were each choosing
 * `KeyboardAvoidingView`'s behavior themselves and re-discovering that a
 * BottomCTA disappears under the keyboard; the platform answer is fixed, so it
 * lives in the contract and this renderer just applies it.
 */
/**
 * True inside a region that already keeps itself above the keyboard (KeyboardAvoiding, a keyboard-aware
 * Sheet or Dialog). Nested layouts skip their own avoidance: both measuring at the same keyboard event
 * would each see the full overlap and pad twice.
 */
export declare const KeyboardAvoidanceContext: import("react").Context<boolean>;
/**
 * Fields inside an OverlayRegion (a contained host region such as a Utilverse mini-app preview) raise a keyboard that
 * belongs to that region: its overlays and screens meet the keyboard inside it, against the region's own frame. A
 * keyboard-avoiding layout around the region (a ScreenLayout with a footer under the preview) must then stay where it
 * is; lifting its footer as well squeezed the region between the header and a footer floating on the keyboard, and a
 * sheet open in it lost its lower fields and its button (2026-12-08 Utilverse 초안 preview, a 거래 입력 sheet).
 * The region claims the keyboard while one of its fields has focus (focus events bubble through the React tree,
 * portals included) and releases it on blur.
 */
export type NestedKeyboardOwners = Readonly<{
    claim(key: object, focused: boolean): void;
}>;
export declare const NestedKeyboardOwnersContext: import("react").Context<Readonly<{
    claim(key: object, focused: boolean): void;
}> | null>;
/**
 * Height of the keyboard overlapping `host`'s bottom edge. Padding only the real overlap keeps hosts above
 * a tab bar or toolbar from showing an empty band (2026-10-16). A keyboard claimed by a nested OverlayRegion
 * (NestedKeyboardOwnersContext, which the caller provides with `nestedOwners`) overlaps nothing of the host's own.
 */
export declare function useKeyboardAvoidanceHost(host: RefObject<Pick<ComponentRef<typeof View>, "measureInWindow"> | null>, enabled?: boolean): {
    overlap: number;
    nestedOwners: NestedKeyboardOwners;
};
export declare function useKeyboardOverlap(host: RefObject<Pick<ComponentRef<typeof View>, "measureInWindow"> | null>, enabled?: boolean): number;
/**
 * After the keyboard settles, scroll the focused input inside `scroll` into view. A shrunken ScrollView
 * does not do this by itself, so lower fields stayed hidden (2026-10-16 keyboard audit).
 * Returns an onScroll handler that tracks the offset; merge it with any host handler.
 */
export declare function useScrollFocusedInputIntoView(scroll: RefObject<ComponentRef<typeof ScrollView> | null>, enabled?: boolean, margin?: number): (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
export declare function KeyboardAvoiding({ children, offset, safeAreaBottom, style }: KeyboardAvoidingProps): import("react").JSX.Element;
export declare function useInsideKeyboardAvoidance(): boolean;
/** Re-exported so a product does not import the contract twice for one value. */
export { resolveKeyboardAvoidanceBehavior };
//# sourceMappingURL=keyboard.d.ts.map