import type { ComponentRef } from "react";
import { resolveKeyboardAvoidanceBehavior, type KeyboardAvoidanceDescriptor } from "@hjmds/design-contracts/components/native-platform";
import { type ReactNode, type RefObject } from "react";
import { View, type ScrollView, type StyleProp, type ViewStyle } from "react-native";
import { type KeyboardGlide, type KeyboardGlideScope } from "./internal/keyboard-glide.js";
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
 * portals included) and releases it on blur. `holds` says whether the claiming field still has focus: a field removed
 * while focused sends no blur (below), so a claim is read through it rather than kept until a release that never comes.
 */
export type NestedKeyboardOwners = Readonly<{
    claim(key: object, focused: boolean, holds?: () => boolean): void;
}>;
export declare const NestedKeyboardOwnersContext: import("react").Context<Readonly<{
    claim(key: object, focused: boolean, holds?: () => boolean): void;
}> | null>;
/**
 * Height of the keyboard overlapping `host`'s bottom edge. Padding only the real overlap keeps hosts above
 * a tab bar or toolbar from showing an empty band (2026-10-16). A keyboard claimed by a nested OverlayRegion
 * (NestedKeyboardOwnersContext, which the caller provides with `nestedOwners`) overlaps nothing of the host's own; inside
 * such a region, a keyboard the region does not own (RegionKeyboardOwnershipContext) overlaps nothing of the host's either.
 * `overlap` is the keyboard as it is. A host that moves with it lays out by `glide.layout` (keyboard-glide.ts), which
 * follows once the motion has ended; `roomLost` says what that takes from the host's content.
 * The overlap depends on the host's frame as much as on the keyboard's, so the host passes its layout changes to
 * `onHostLayout` and a shown keyboard is measured again against the new frame.
 */
export declare function useKeyboardAvoidanceHost(host: RefObject<Pick<ComponentRef<typeof View>, "measureInWindow"> | null>, enabled?: boolean, roomLost?: KeyboardGlideScope["roomLost"]): {
    overlap: number;
    glide: KeyboardGlide;
    nestedOwners: NestedKeyboardOwners;
    onHostLayout: () => void;
};
export declare function useKeyboardOverlap(host: RefObject<Pick<ComponentRef<typeof View>, "measureInWindow"> | null>, enabled?: boolean): number;
/**
 * After the keyboard settles, scroll the focused input inside `scroll` into view. A shrunken ScrollView
 * does not do this by itself, so lower fields stayed hidden (2026-10-16 keyboard audit).
 * Returns an onScroll handler that tracks the offset; merge it with any host handler.
 */
export declare function useScrollFocusedInputIntoView(scroll: RefObject<ComponentRef<typeof ScrollView> | null>, enabled?: boolean, margin?: number): (event: import("react-native").NativeSyntheticEvent<import("react-native").NativeScrollEvent>) => void;
export declare function KeyboardAvoiding({ children, offset, safeAreaBottom, style }: KeyboardAvoidingProps): import("react").JSX.Element;
export declare function useInsideKeyboardAvoidance(): boolean;
/** Re-exported so a product does not import the contract twice for one value. */
export { resolveKeyboardAvoidanceBehavior };
//# sourceMappingURL=keyboard.d.ts.map