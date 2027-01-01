import type { HjmDesignProfile } from "@hjmds/design-contracts/design-profile";
import { type ProviderBrandPaletteMode, type DesignSystemDirection, type DesignSystemDensity, type DesignSystemProviderValue, type DesignSystemTextScale, type ResolveDesignSystemEnvironmentOptions } from "@hjmds/design-contracts/components/design-system-provider";
import type { ThemePreference } from "@hjmds/design-contracts/colors";
import type { HapticIntent } from "@hjmds/design-contracts/components/native-platform";
import { spacing } from "@hjmds/design-contracts/foundations";
import { type ReactNode } from "react";
import type { NativeTextScaling } from "./internal/styles.js";
type NativeSurfaceEffects = Readonly<{
    /** Decorative whole-surface backdrop. Return null when the installed host is unavailable. */
    renderBackdrop?: (input: Readonly<{
        strength: number;
        theme: "light" | "dark";
    }>) => ReactNode;
    /** Host confirms New Architecture and, on Android, API >= 29. Off by default. */
    insetShadows?: boolean;
}>;
export type HjmNativeTheme = DesignSystemProviderValue & Readonly<{
    colors: DesignSystemProviderValue["palette"]["theme"];
    surfaceEffects?: NativeSurfaceEffects;
    reducedTransparency: boolean;
    surfaceMaterial: NonNullable<HjmDesignProfile["material"]["surface"]> | null;
    /**
     * Native lets the OS scale text automatically. A product-supplied scale,
     * however, must be applied by HJM exactly once instead of being multiplied
     * by the OS a second time.
     */
    textScaling: NativeTextScaling;
    /** Which UI face renders text: the OS font, or the bundled Pretendard faces once the host has loaded them. */
    fonts: HjmNativeFonts;
    /** The product's label for the iOS number pad's done key (HjmNativeProviderProps.keyboardDoneLabel); none: no key. */
    keyboardDoneLabel?: string;
    tokens: Readonly<{
        spacing: typeof spacing;
        radius: HjmDesignProfile["tokens"]["radius"];
        typography: HjmDesignProfile["tokens"]["typography"];
        shadow: HjmDesignProfile["tokens"]["shadow"];
        fontFamily: HjmDesignProfile["tokens"]["fontFamily"];
    }>;
}>;
/** Per-theme partial palette merged over the HJM defaults; see docs/brand-boundary.md. */
export type HjmNativeBrandPalette = NonNullable<ResolveDesignSystemEnvironmentOptions["brandPalette"]>;
export type HjmNativeBrandPaletteMode = ProviderBrandPaletteMode;
type HjmNativeProviderEnvironmentProps = Readonly<{
    value?: never;
    theme?: ThemePreference;
    direction?: DesignSystemDirection;
    textScale?: DesignSystemTextScale;
    reducedMotion?: boolean;
    minimumVisualTarget?: boolean;
    density?: DesignSystemDensity;
    /**
     * The supported brand route. Before 1.5.0 branding required a hand-built
     * `value`, which also stopped following the OS theme, text scale and
     * reduced-motion settings.
     */
    brandPalette?: HjmNativeBrandPalette;
    /**
     * How `brandPalette` meets the nearest ancestor's (default `replace`: only the supplied roles over the HJM
     * defaults). `extend` merges the supplied roles over the inherited palette per theme, so a nested scope passes
     * only the roles it changes. No effect without `brandPalette`.
     */
    brandPaletteMode?: HjmNativeBrandPaletteMode;
    /** Appearance and interaction defaults defined once by the product. Explicit props win. */
    designProfile?: HjmDesignProfile;
}>;
type HjmNativeProviderValueProps = Readonly<{
    /** Pre-resolved environment and product palette for first-party renderer adaptation. */
    value: DesignSystemProviderValue;
    theme?: never;
    direction?: never;
    textScale?: never;
    reducedMotion?: never;
    minimumVisualTarget?: never;
    density?: never;
    brandPalette?: never;
    brandPaletteMode?: never;
    designProfile?: never;
}>;
/** Window insets in points, usually `useSafeAreaInsets()` from react-native-safe-area-context. */
export type HjmNativeSafeAreaInsets = Readonly<{
    top?: number;
    right?: number;
    bottom?: number;
    left?: number;
}>;
/**
 * `pretendard` after the host registered `hjmPretendardFonts` (e.g. expo-font `useFonts`); until then
 * `system`, because naming an unregistered family errors on iOS. Nested providers inherit it.
 */
export type HjmNativeFonts = "system" | "pretendard";
export type HjmNativeProviderProps = Readonly<{
    children: ReactNode;
    fonts?: HjmNativeFonts;
    /**
     * Window safe-area insets that full-screen overlays (Sheet, DatePicker, Select,
     * Combobox) apply when the call site passes none. Added after the 2026-09-30
     * audit found sheet content under the iOS home indicator and the Android
     * navigation bar because every call site had to remember the prop. The core
     * entry cannot import the optional safe-area peer, so the host measures once
     * here; nested providers inherit the nearest supplied value.
     */
    safeAreaInsets?: HjmNativeSafeAreaInsets;
    /** Register optional native effects once; nested providers inherit them.
     * No Expo/Skia peer enters the core graph. `{}` opts this subtree out. */
    surfaceEffects?: NativeSurfaceEffects;
    /**
     * The localized label of the done key HJM text inputs put above an iOS number pad (number-pad, decimal-pad,
     * phone-pad), which has no return key: a number typed into a NumberField or a numeric TextField could only be left by
     * tapping another field (2026-12-16 Utilverse QA). Pressing it ends editing like a return key: `onSubmitEditing`, then
     * blur (NumberField commits there). Copy is the product's (brand-boundary §4), so without a label no key is drawn.
     * Nested providers inherit it. Android number keyboards carry their own done key; Web is unaffected.
     */
    keyboardDoneLabel?: string;
    /**
     * Plays a haptic (the product injects expo-haptics) when a person changes a Switch, Checkbox, Chip, SegmentedControl,
     * NumberField or liked heart, arms a row swipe, moves a sortable row, holds a menu open, or a Button confirms its
     * completion. Without it nothing is played. Nested providers inherit the nearest one, and a new function on every
     * render re-renders nothing. A product drops its own call on the same controls, or they play twice.
     */
    haptics?: (intent: HapticIntent) => void;
}> & (HjmNativeProviderEnvironmentProps | HjmNativeProviderValueProps);
export declare function HjmNativeProvider({ children, theme, direction, textScale, reducedMotion, minimumVisualTarget, density, brandPalette: suppliedBrandPalette, brandPaletteMode, designProfile: suppliedDesignProfile, value: suppliedValue, safeAreaInsets: suppliedInsets, surfaceEffects: suppliedSurfaceEffects, fonts: suppliedFonts, keyboardDoneLabel: suppliedKeyboardDoneLabel, haptics: suppliedHaptics, }: HjmNativeProviderProps): import("react").JSX.Element;
export declare function useHjmNativeTheme(): HjmNativeTheme;
/** Insets supplied to the nearest HjmNativeProvider; `{}` when the host supplied none. */
export declare function useHjmNativeSafeAreaInsets(): HjmNativeSafeAreaInsets;
export {};
//# sourceMappingURL=provider.d.ts.map