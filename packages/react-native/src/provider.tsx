import type { HjmDesignProfile } from "@hjmds/design-contracts/design-profile";
import { resolveSurfaceFillOpacity } from "@hjmds/design-contracts/palette-contrast";
import {
  resolveDesignSystemProviderValue,
  resolveProviderBrandPalette,
  type ProviderBrandPaletteMode,
  validateDesignSystemProviderValue,
  type DesignSystemDirection,
  type DesignSystemDensity,
  type DesignSystemEnvironmentInput,
  type DesignSystemProviderValue,
  type DesignSystemTextScale,
  type ResolveDesignSystemEnvironmentOptions,
} from "@hjmds/design-contracts/components/design-system-provider";
import type { ThemePreference } from "@hjmds/design-contracts/colors";
import type { HapticIntent } from "@hjmds/design-contracts/components/native-platform";
import { spacing, radius, typography, shadow, fontFamily, pretendardNativeFaces } from "@hjmds/design-contracts/foundations";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  AccessibilityInfo,
  I18nManager,
  Platform,
  useColorScheme,
  useWindowDimensions,
} from "react-native";

import { HapticsContext, useHaptics } from "./internal/haptics.js";
import type { NativeTextScaling } from "./internal/styles.js";

type NativeSurfaceEffects = Readonly<{
  /** Decorative whole-surface backdrop. Return null when the installed host is unavailable. */
  renderBackdrop?: (input: Readonly<{ strength: number; theme: "light" | "dark" }>) => ReactNode;
  /** Host confirms New Architecture and, on Android, API >= 29. Off by default. */
  insetShadows?: boolean;
}>;

export type HjmNativeTheme = DesignSystemProviderValue &
  Readonly<{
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

const HjmNativeThemeContext = createContext<HjmNativeTheme | null>(null);

/**
 * The nearest ancestor's brand palette, so a nested provider keeps the product
 * brand; the resolved palette cannot be split back into defaults and overrides.
 */
const HjmNativeBrandPaletteContext = createContext<HjmNativeBrandPalette | undefined>(undefined);

const noInsets: HjmNativeSafeAreaInsets = {};
const HjmNativeSafeAreaContext = createContext<HjmNativeSafeAreaInsets>(noInsets);

const subscribeHydration = () => () => undefined;
const clientSnapshot = () => true;
const serverSnapshot = () => false;

function useSystemReducedMotion(observe: boolean): boolean {
  // AccessibilityInfo resolves asynchronously. Treat the unknown first frame
  // as reduced motion so a surface never starts an animation before the OS
  // preference is known; an explicit Provider value still wins immediately.
  const [reducedMotion, setReducedMotion] = useState(true);

  useEffect(() => {
    if (!observe) return undefined;
    let active = true;
    let changed = false;
    // A live OS event is newer than the initial asynchronous snapshot. Keep
    // motion suppressed if that snapshot fails, without losing a later event.
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (active && !changed) setReducedMotion(enabled);
    }).catch(() => { if (active && !changed) setReducedMotion(true); });
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (enabled) => {
        changed = true;
        if (active) setReducedMotion(enabled);
      },
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, [observe]);

  return reducedMotion;
}

function useSystemReducedTransparency(observe: boolean): boolean {
  // iOS resolves asynchronously; keep unknown/failing hosts opaque. Android has
  // no equivalent AccessibilityInfo preference. Nested providers share one query.
  const [reduced, setReduced] = useState(Platform.OS === "ios");
  useEffect(() => {
    if (!observe || Platform.OS !== "ios") return undefined;
    let active = true;
    let changed = false;
    void AccessibilityInfo.isReduceTransparencyEnabled().then(enabled => {
      if (active && !changed) setReduced(enabled);
    }).catch(() => { if (active && !changed) setReduced(true); });
    const subscription = AccessibilityInfo.addEventListener("reduceTransparencyChanged", enabled => {
      changed = true;
      if (active) setReduced(enabled);
    });
    return () => { active = false; subscription.remove(); };
  }, [observe]);
  return reduced;
}

function toEnvironmentInput(
  props: HjmNativeProviderEnvironmentProps,
): DesignSystemEnvironmentInput {
  return {
    ...(props.density === undefined ? {} : { density: props.density }),
    ...(props.theme === undefined ? {} : { theme: props.theme }),
    ...(props.direction === undefined ? {} : { direction: props.direction }),
    ...(props.textScale === undefined ? {} : { textScale: props.textScale }),
    ...(props.reducedMotion === undefined ? {} : { reducedMotion: props.reducedMotion }),
    ...(props.minimumVisualTarget === undefined
      ? {}
      : { minimumVisualTarget: props.minimumVisualTarget }),
  };
}

export function HjmNativeProvider({
  children,
  theme,
  direction,
  textScale,
  reducedMotion,
  minimumVisualTarget,
  density,
  brandPalette: suppliedBrandPalette,
  brandPaletteMode,
  designProfile: suppliedDesignProfile,
  value: suppliedValue,
  safeAreaInsets: suppliedInsets,
  surfaceEffects: suppliedSurfaceEffects,
  fonts: suppliedFonts,
  keyboardDoneLabel: suppliedKeyboardDoneLabel,
  haptics: suppliedHaptics,
}: HjmNativeProviderProps) {
  const inheritedHaptics = useHaptics();
  const latestHaptics = useRef(inheritedHaptics); latestHaptics.current = suppliedHaptics ?? inheritedHaptics;
  const [playHaptic] = useState(() => (intent: HapticIntent) => latestHaptics.current(intent));
  const parent = useContext(HjmNativeThemeContext);
  const fonts = suppliedFonts ?? parent?.fonts ?? "system";
  // The label is the key's only content and accessible name; an empty one would draw a blank, unnamed button.
  if (suppliedKeyboardDoneLabel !== undefined && suppliedKeyboardDoneLabel.trim() === "") {
    throw new TypeError("HjmNativeProvider keyboardDoneLabel must not be empty");
  }
  const keyboardDoneLabel = suppliedKeyboardDoneLabel ?? parent?.keyboardDoneLabel;
  const designProfile = suppliedDesignProfile ?? parent?.designProfile;
  const surfaceEffects = suppliedSurfaceEffects ?? parent?.surfaceEffects;
  const observeTransparency = Boolean(surfaceEffects?.renderBackdrop) && (parent === null || surfaceEffects !== parent.surfaceEffects);
  const systemReducedTransparency = useSystemReducedTransparency(observeTransparency);
  const reducedTransparency = observeTransparency ? systemReducedTransparency : parent?.reducedTransparency ?? (Platform.OS === "ios");
  const inheritedInsets = useContext(HjmNativeSafeAreaContext);
  const safeAreaInsets = suppliedInsets ?? inheritedInsets;
  const inheritedBrandPalette = useContext(HjmNativeBrandPaletteContext);
  const brandPalette = useMemo(() => resolveProviderBrandPalette(inheritedBrandPalette, suppliedBrandPalette, suppliedValue, brandPaletteMode), [inheritedBrandPalette, suppliedBrandPalette, suppliedValue, brandPaletteMode]);
  const colorScheme = useColorScheme();
  // Match Expo web's light server snapshot to avoid stale styles after hydration;
  // native stays immediate. See README: static-web theme precedence.
  const isClient = useSyncExternalStore(subscribeHydration, clientSnapshot, serverSnapshot);
  const systemTheme = colorScheme === "dark" && (Platform.OS !== "web" || isClient)
    ? "dark"
    : "light";
  const systemReducedMotion = useSystemReducedMotion(
    suppliedValue === undefined && reducedMotion === undefined && parent === null,
  );
  const { fontScale: systemTextScale } = useWindowDimensions();
  const environment = useMemo(
    () =>
      toEnvironmentInput({
        ...(density === undefined ? {} : { density }),
        ...(theme === undefined ? {} : { theme }),
        ...(direction === undefined ? {} : { direction }),
        ...(textScale === undefined ? {} : { textScale }),
        ...(reducedMotion === undefined ? {} : { reducedMotion }),
        ...(minimumVisualTarget === undefined ? {} : { minimumVisualTarget }),
      }),
    [density, direction, minimumVisualTarget, reducedMotion, textScale, theme],
  );

  const contextValue = useMemo<HjmNativeTheme>(() => {
    const resolved = suppliedValue ?? resolveDesignSystemProviderValue(
      environment,
      {
        systemTheme,
        systemDirection: I18nManager.isRTL ? "rtl" : "ltr",
        systemTextScale,
        systemReducedMotion,
        ...(brandPalette === undefined ? {} : { brandPalette }),
        ...(designProfile === undefined ? {} : { designProfile }),
        ...(parent === null ? {} : { parent: parent.environment }),
      },
    );
    validateDesignSystemProviderValue(resolved);
    const textScalingMode = suppliedValue !== undefined || textScale !== undefined
      ? "controlled"
      : parent?.textScaling.mode ?? "native";
    return {
      ...resolved,
      colors: resolved.palette.theme,
      ...(surfaceEffects === undefined ? {} : { surfaceEffects }),
      reducedTransparency,
      // Resolve palette contrast once per Provider, not again for every card or
      // every input render. The final palette already includes product overrides.
      surfaceMaterial: resolved.designProfile?.material.surface ? {
        ...resolved.designProfile.material.surface,
        fillOpacity: resolved.designProfile.material.surface.blurStrength
          ? resolveSurfaceFillOpacity(resolved.designProfile.material.surface.fillOpacity, resolved.palette.theme) : 1,
      } : null,
      textScaling: {
        mode: textScalingMode,
        scale: resolved.environment.textScale,
      },
      fonts,
      ...(keyboardDoneLabel === undefined ? {} : { keyboardDoneLabel }),
      // A profile that only selects controls inherits the neutral font stack. Keep the host's loaded
      // Pretendard there; a custom profile UI stack still wins (including separately registered assets).
      tokens: { spacing, radius, typography, shadow, ...resolved.designProfile?.tokens,
        fontFamily: {
          ...(resolved.designProfile?.tokens.fontFamily ?? fontFamily),
          ...(fonts === "pretendard" && (resolved.designProfile?.tokens.fontFamily.ui ?? fontFamily.ui).join("\0") === fontFamily.ui.join("\0")
            ? { ui: [pretendardNativeFaces["400"]] } : {}),
        },
      },
    };
  }, [brandPalette, designProfile, environment, parent, suppliedValue, systemReducedMotion, systemTextScale, systemTheme, surfaceEffects, reducedTransparency, fonts, keyboardDoneLabel]);

  return (
    <HjmNativeThemeContext.Provider value={contextValue}>
      <HjmNativeBrandPaletteContext.Provider value={brandPalette}>
        <HjmNativeSafeAreaContext.Provider value={safeAreaInsets}>
          <HapticsContext.Provider value={playHaptic}>{children}</HapticsContext.Provider>
        </HjmNativeSafeAreaContext.Provider>
      </HjmNativeBrandPaletteContext.Provider>
    </HjmNativeThemeContext.Provider>
  );
}

export function useHjmNativeTheme(): HjmNativeTheme {
  const value = useContext(HjmNativeThemeContext);
  if (value === null) {
    throw new Error("useHjmNativeTheme must be used inside HjmNativeProvider");
  }
  return value;
}

/** Insets supplied to the nearest HjmNativeProvider; `{}` when the host supplied none. */
export function useHjmNativeSafeAreaInsets(): HjmNativeSafeAreaInsets {
  return useContext(HjmNativeSafeAreaContext);
}
