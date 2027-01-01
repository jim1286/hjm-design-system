import { jsx as _jsx } from "react/jsx-runtime";
import { resolveSurfaceFillOpacity } from "@hjmds/design-contracts/palette-contrast";
import { resolveDesignSystemProviderValue, resolveProviderBrandPalette, validateDesignSystemProviderValue, } from "@hjmds/design-contracts/components/design-system-provider";
import { spacing, radius, typography, shadow, fontFamily, pretendardNativeFaces } from "@hjmds/design-contracts/foundations";
import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, } from "react";
import { AccessibilityInfo, I18nManager, Platform, useColorScheme, useWindowDimensions, } from "react-native";
import { HapticsContext, useHaptics } from "./internal/haptics.js";
const HjmNativeThemeContext = createContext(null);
/**
 * The nearest ancestor's brand palette, so a nested provider keeps the product
 * brand; the resolved palette cannot be split back into defaults and overrides.
 */
const HjmNativeBrandPaletteContext = createContext(undefined);
const noInsets = {};
const HjmNativeSafeAreaContext = createContext(noInsets);
const subscribeHydration = () => () => undefined;
const clientSnapshot = () => true;
const serverSnapshot = () => false;
function useSystemReducedMotion(observe) {
    // AccessibilityInfo resolves asynchronously. Treat the unknown first frame
    // as reduced motion so a surface never starts an animation before the OS
    // preference is known; an explicit Provider value still wins immediately.
    const [reducedMotion, setReducedMotion] = useState(true);
    useEffect(() => {
        if (!observe)
            return undefined;
        let active = true;
        let changed = false;
        // A live OS event is newer than the initial asynchronous snapshot. Keep
        // motion suppressed if that snapshot fails, without losing a later event.
        void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
            if (active && !changed)
                setReducedMotion(enabled);
        }).catch(() => { if (active && !changed)
            setReducedMotion(true); });
        const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", (enabled) => {
            changed = true;
            if (active)
                setReducedMotion(enabled);
        });
        return () => {
            active = false;
            subscription.remove();
        };
    }, [observe]);
    return reducedMotion;
}
function useSystemReducedTransparency(observe) {
    // iOS resolves asynchronously; keep unknown/failing hosts opaque. Android has
    // no equivalent AccessibilityInfo preference. Nested providers share one query.
    const [reduced, setReduced] = useState(Platform.OS === "ios");
    useEffect(() => {
        if (!observe || Platform.OS !== "ios")
            return undefined;
        let active = true;
        let changed = false;
        void AccessibilityInfo.isReduceTransparencyEnabled().then(enabled => {
            if (active && !changed)
                setReduced(enabled);
        }).catch(() => { if (active && !changed)
            setReduced(true); });
        const subscription = AccessibilityInfo.addEventListener("reduceTransparencyChanged", enabled => {
            changed = true;
            if (active)
                setReduced(enabled);
        });
        return () => { active = false; subscription.remove(); };
    }, [observe]);
    return reduced;
}
function toEnvironmentInput(props) {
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
export function HjmNativeProvider({ children, theme, direction, textScale, reducedMotion, minimumVisualTarget, density, brandPalette: suppliedBrandPalette, brandPaletteMode, designProfile: suppliedDesignProfile, value: suppliedValue, safeAreaInsets: suppliedInsets, surfaceEffects: suppliedSurfaceEffects, fonts: suppliedFonts, keyboardDoneLabel: suppliedKeyboardDoneLabel, haptics: suppliedHaptics, }) {
    const inheritedHaptics = useHaptics();
    const latestHaptics = useRef(inheritedHaptics);
    latestHaptics.current = suppliedHaptics ?? inheritedHaptics;
    const [playHaptic] = useState(() => (intent) => latestHaptics.current(intent));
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
    const systemReducedMotion = useSystemReducedMotion(suppliedValue === undefined && reducedMotion === undefined && parent === null);
    const { fontScale: systemTextScale } = useWindowDimensions();
    const environment = useMemo(() => toEnvironmentInput({
        ...(density === undefined ? {} : { density }),
        ...(theme === undefined ? {} : { theme }),
        ...(direction === undefined ? {} : { direction }),
        ...(textScale === undefined ? {} : { textScale }),
        ...(reducedMotion === undefined ? {} : { reducedMotion }),
        ...(minimumVisualTarget === undefined ? {} : { minimumVisualTarget }),
    }), [density, direction, minimumVisualTarget, reducedMotion, textScale, theme]);
    const contextValue = useMemo(() => {
        const resolved = suppliedValue ?? resolveDesignSystemProviderValue(environment, {
            systemTheme,
            systemDirection: I18nManager.isRTL ? "rtl" : "ltr",
            systemTextScale,
            systemReducedMotion,
            ...(brandPalette === undefined ? {} : { brandPalette }),
            ...(designProfile === undefined ? {} : { designProfile }),
            ...(parent === null ? {} : { parent: parent.environment }),
        });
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
    return (_jsx(HjmNativeThemeContext.Provider, { value: contextValue, children: _jsx(HjmNativeBrandPaletteContext.Provider, { value: brandPalette, children: _jsx(HjmNativeSafeAreaContext.Provider, { value: safeAreaInsets, children: _jsx(HapticsContext.Provider, { value: playHaptic, children: children }) }) }) }));
}
export function useHjmNativeTheme() {
    const value = useContext(HjmNativeThemeContext);
    if (value === null) {
        throw new Error("useHjmNativeTheme must be used inside HjmNativeProvider");
    }
    return value;
}
/** Insets supplied to the nearest HjmNativeProvider; `{}` when the host supplied none. */
export function useHjmNativeSafeAreaInsets() {
    return useContext(HjmNativeSafeAreaContext);
}
//# sourceMappingURL=provider.js.map