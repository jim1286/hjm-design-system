import { resolveScrimOpacity } from "@hjmds/design-contracts/foundations";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { sheetRecipe } from "@hjmds/design-contracts/recipes";
import { fieldRecipe } from "@hjmds/design-contracts/recipes/base";
import { resolveNativeFontStyle, resolveNativeTextScaleProps } from "./internal/styles.js";
import { forwardRef, useCallback, useEffect, useRef, type ComponentProps, type ElementRef, type ReactNode } from "react";
import { BackHandler, View } from "react-native";
import { BottomSheetModal, BottomSheetModalProvider, BottomSheetScrollView, BottomSheetBackdrop, BottomSheetHandle, BottomSheetTextInput, type BottomSheetBackdropProps, type BottomSheetBackgroundProps, type BottomSheetHandleProps } from "@gorhom/bottom-sheet";
import { ReduceMotion } from "react-native-reanimated";
import { Button } from "./actions.js";
import { useInnerScrollYield } from "./internal/inner-scroll-yield.js";
import { useOverlayGate } from "./internal/overlay-gate.js";
import { useHjmNativeSafeAreaInsets, useHjmNativeTheme, type HjmNativeSafeAreaInsets } from "./provider.js";

const handleRecipe = sheetRecipe.handle;
const areaHeight = handleRecipe.areaHeight;

type GestureSheetInputProps = ComponentProps<typeof BottomSheetTextInput>;
/**
 * The keyboard-aware input with the HJM field frame. The raw library input had no
 * border or padding, so it read as plain text (2026-09-30 audit).
 */
export const GestureSheetInput: ReturnType<typeof forwardRef<ElementRef<typeof BottomSheetTextInput>, GestureSheetInputProps>> = forwardRef<ElementRef<typeof BottomSheetTextInput>, GestureSheetInputProps>(
  function GestureSheetInput({ style, ...props }, ref) {
    const { colors, textScaling, tokens } = useHjmNativeTheme();
    const metrics = tokens.typography[fieldRecipe.textVariant];
    // Preserve the sheet's keyboard-tracking host, but derive its presentation
    // and font scaling from the same recipe as TextField instead of a third style.
    const scaled = resolveNativeTextScaleProps(textScaling, [{
      ...resolveNativeFontStyle(tokens.fontFamily.ui),
      borderColor: colors[fieldRecipe.states.idle.border],
      borderRadius: tokens.radius[fieldRecipe.shapes[fieldRecipe.defaults.shape]],
      borderWidth: fieldRecipe.borderWidth,
      backgroundColor: colors[fieldRecipe.variants[fieldRecipe.defaults.variant].background],
      color: colors.text, fontSize: metrics.fontSize, fontWeight: metrics.fontWeight,
      lineHeight: metrics.lineHeight, minHeight: fieldRecipe.minHeight,
      paddingHorizontal: fieldRecipe.paddingHorizontal, paddingVertical: fieldRecipe.paddingVertical,
    }, style], props.allowFontScaling);
    return <BottomSheetTextInput ref={ref} placeholderTextColor={colors[fieldRecipe.placeholder.color]}
      {...props} {...scaled} />;
  },
);

/**
 * Open sheets, newest last. Android back inside an RN Modal goes to the Modal's
 * onRequestClose and never reaches BackHandler, so the host closed instead of the
 * sheet (2026-09-30 audit). A host that renders GestureSheet inside a Modal calls
 * `dismissTopGestureSheet()` from onRequestClose first; BackHandler still covers
 * sheets outside a Modal. Rejected: patching the Modal, which the host owns.
 */
const openSheets: Array<() => void> = [];
/** Closes the newest open GestureSheet. Returns false when none is open (let the host close). */
export function dismissTopGestureSheet(): boolean {
  const close = openSheets[openSheets.length - 1];
  if (!close) return false;
  close();
  return true;
}
export function GestureSheetProvider({ children }: { children: ReactNode }) {
  // Fixed points keep public index semantics stable; dynamic sizing inserts another point.
  return <BottomSheetModalProvider>{children}</BottomSheetModalProvider>;
}
export type GestureSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  closeLabel: string;
  children: ReactNode;
  snapPoints?: readonly (number | `${number}%`)[];
  initialIndex?: number;
  busy?: boolean;
  /** Defaults to the HjmNativeProvider insets; keeps the full snap below the status bar. */
  safeAreaInsets?: HjmNativeSafeAreaInsets;
};

/** Explicit gesture variant: it does not silently change the canonical Sheet. */
export function GestureSheet({ open: opened, onOpenChange, title, closeLabel, children,
  snapPoints = ["50%", "90%"], initialIndex = 0, busy = false, safeAreaInsets }: GestureSheetProps) {
  const theme = useHjmNativeTheme();
  // Not a Modal, but its portal is the provider's, usually at the app root, above every screen all the same.
  const innerScrollYield = useInnerScrollYield();
  const { shown: open } = useOverlayGate({ open: opened, windowOnly: true, busy, notifyLeave: () => onOpenChange(false) });
  const providerInsets = useHjmNativeSafeAreaInsets();
  const topInset = safeAreaInsets?.top ?? providerInsets.top ?? 0;
  const bottomInset = safeAreaInsets?.bottom ?? providerInsets.bottom ?? 0;
  const modal = useRef<BottomSheetModal>(null);
  const presented = useRef(false);
  const openRef = useRef(open); openRef.current = open;
  const closeState = useRef({ busy, onOpenChange }); closeState.current = { busy, onOpenChange };
  if (!title.trim() || !closeLabel.trim() || !snapPoints.length || !Number.isInteger(initialIndex) || initialIndex < 0 || initialIndex >= snapPoints.length ||
    snapPoints.some(point => typeof point === "number" ? !Number.isFinite(point) || point <= 0 : !/^\d+(\.\d+)?%$/.test(point) || parseFloat(point) <= 0 || parseFloat(point) > 100)) {
    throw new TypeError("GestureSheet needs labels, positive snap points and a valid index");
  }
  useEffect(() => {
    if (open) {
      presented.current = true;
      modal.current?.present();
    } else if (presented.current) {
      // Gorhom 5.2 dismisses an unmounted modal into DISMISSING; its later portal
      // mount is then rejected. Only dismiss sessions this adapter has presented.
      presented.current = false;
      modal.current?.dismiss();
    }
  }, [open]);
  useEffect(() => {
    if (!open) return;
    // Busy keeps the sheet but still consumes back, as before.
    // Keep presentation order stable when an older sheet rerenders or becomes busy.
    const close = () => { if (!closeState.current.busy) closeState.current.onOpenChange(false); };
    openSheets.push(close);
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => { close(); return true; });
    return () => {
      subscription.remove();
      const at = openSheets.lastIndexOf(close);
      if (at >= 0) openSheets.splice(at, 1);
    };
  }, [open]);
  // The library's backdrop and handle announce English defaults ("Bottom sheet
  // backdrop", "Bottom sheet handle"; 2026-09-30 audit). The backdrop becomes a
  // localized dismiss button like the canonical Sheet's, and only while it can
  // dismiss; the handle leaves the tree because the close button is the
  // accessible route between snap points' end states.
  const backdrop = useCallback((props: BottomSheetBackdropProps) => <BottomSheetBackdrop {...props}
    accessible={!busy} accessibilityLabel={closeLabel} accessibilityHint="" accessibilityRole="button"
    opacity={resolveScrimOpacity(theme.environment.theme)} appearsOnIndex={0} disappearsOnIndex={-1} pressBehavior={busy ? "none" : "close"} />, [busy, closeLabel, theme.environment.theme]);
  const handle = useCallback((props: BottomSheetHandleProps) => <BottomSheetHandle {...props} accessible={false}
    style={{ paddingTop: (areaHeight - handleRecipe.height) / 2, paddingBottom: (areaHeight - handleRecipe.height) / 2 }}
    indicatorStyle={{ width: handleRecipe.width, height: handleRecipe.height, backgroundColor: resolveColorReference(handleRecipe.color, theme.palette) }} />, [theme.palette]);
  // The library background is itself an accessible "Bottom Sheet" adjustable element
  // (hardcoded, no prop), so it is replaced with a plain surface.
  const background = useCallback(({ style, pointerEvents }: BottomSheetBackgroundProps) => <View accessible={false}
    pointerEvents={pointerEvents} style={[{ borderTopLeftRadius: theme.tokens.radius[sheetRecipe.content.radius], borderTopRightRadius: theme.tokens.radius[sheetRecipe.content.radius] }, style]} />,
  [theme.tokens.radius]);
  // Fixed points keep public index semantics stable; dynamic sizing inserts another point.
  // accessible={false}: the container defaulted to one "Bottom Sheet" element that
  // swallowed the title, input and close button; the localized title replaces the
  // English default name wherever the container is still listed. topInset keeps the 90% snap below
  // the status bar, where the title used to sit (2026-09-30 audit).
  return <BottomSheetModal ref={modal} index={initialIndex} snapPoints={[...snapPoints]}
    accessible={false} accessibilityLabel={title} accessibilityRole="none" topInset={topInset} handleComponent={handle} backgroundComponent={background}
    enableDynamicSizing={false} enablePanDownToClose={!busy} backdropComponent={backdrop}
    overrideReduceMotion={theme.environment.reducedMotion ? ReduceMotion.Always : ReduceMotion.System}
    backgroundStyle={{ backgroundColor: theme.colors.bg }}
    onDismiss={() => { presented.current = false; if (openRef.current) onOpenChange(false); }}>
    <BottomSheetScrollView {...innerScrollYield} keyboardShouldPersistTaps="handled">
      <View accessibilityViewIsModal style={{ gap: theme.tokens.spacing.sm, padding: theme.tokens.spacing.lg, paddingBottom: theme.tokens.spacing.lg + bottomInset }}>
        {/* 2026-10-17 user decision: no visible sheet title. The header stays for screen readers, off layout. */}
        <View accessible accessibilityRole="header" accessibilityLabel={title}
          style={{ position: "absolute", top: 0, start: 0, width: 1, height: 1, overflow: "hidden" }} />
        {children}
        <Button disabled={busy} onPress={() => onOpenChange(false)}>{closeLabel}</Button>
      </View>
    </BottomSheetScrollView>
  </BottomSheetModal>;
}
