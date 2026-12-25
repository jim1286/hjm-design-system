import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Image, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import {
  circularPhotoCoverScale, circularPhotoCropRecipe, resolveCircularPhotoCrop, type CircularPhotoCropRect, type CircularPhotoCropState,
} from "@hjmds/design-contracts/components/image";
import { Button } from "../actions.js";
import { Stack, Text } from "../primitives.js";
import { panCircularPhoto, pinchCircularPhoto, type PhotoPanReading, type PhotoPinchStart } from "./circular-photo-gesture.js";
import { OverlayGround } from "./overlay-ground.js";
import { WindowModal } from "./overlay-containment.js";
import { WindowStatusBar } from "./window-status-bar.js";
import { useOverlayGate } from "./overlay-gate.js";
import { HjmNativeProvider } from "../provider.js";
import { useMeasureBeforePaint } from "./use-measure-before-paint.js";

export type CircularPhotoCropperProps = Readonly<{
  open: boolean;
  /** The picked photo with its intrinsic pixel size (expo-image-picker asset width/height). */
  source: Readonly<{ uri: string; width: number; height: number }>;
  title: string;
  /** Short instruction under the circle, e.g. "Drag and pinch to fit". */
  hint?: string;
  confirmLabel: string;
  cancelLabel: string;
  /** While the product crops/uploads; both actions are locked. */
  busy?: boolean;
  safeAreaInsets: Readonly<{ top: number; bottom: number }>;
  onCancel(): void;
  /** Source-pixel square under the circle; the product crops (expo-image-manipulator) and uploads it. */
  onConfirm(crop: CircularPhotoCropRect): void;
}>;

/**
 * Instagram-style circular framing for profile photos (2026-10-29 user rule, all apps): drag to move and pinch to zoom
 * inside a circular mask on the black photo surface. HJM owns the gestures, clamping and mask; the product owns picking,
 * cropping and upload.
 */
export function CircularPhotoCropper(props: CircularPhotoCropperProps) {
  if (!props.open) return null;
  if ([props.title, props.confirmLabel, props.cancelLabel].some(label => !label.trim()) || !props.source.uri.trim() ||
    !(props.source.width > 0 && props.source.height > 0)) throw new TypeError("CircularPhotoCropper needs labels and a sized source");
  // Same black surface as ImageViewer in every theme. Only `bg` is HJM's: `extend` keeps the product's dark roles
  // (its confirm button's primary/onPrimary), which `replace` reset to HJM defaults, so a product scope such as the
  // Utilverse BurnTok zone's white primary showed the default blue here (2026-12-07 simulator review).
  return <HjmNativeProvider theme="dark" brandPalette={{ dark: { bg: "#000000" } }} brandPaletteMode="extend"><CropSession key={props.source.uri} {...props} /></HjmNativeProvider>;
}

function CropSession({ source, title, hint, confirmLabel, cancelLabel, busy = false, safeAreaInsets, onCancel, onConfirm }: CircularPhotoCropperProps) {
  // Hidden, not cancelled, while another screen is in front: the framing lives out here and is there on return.
  const { shown, departedRef } = useOverlayGate({ open: true, windowOnly: true, keeps: true, busy, notifyLeave: () => onCancel() });
  const { width, height } = useWindowDimensions();
  const viewport = Math.max(1, Math.min(width - circularPhotoCropRecipe.gutter * 2, height * 0.55));
  const cover = circularPhotoCoverScale(source.width, source.height, viewport);
  const displayW = source.width * cover, displayH = source.height * cover;
  const maxZoom = circularPhotoCropRecipe.maxZoom;
  // The place is kept in circle widths, not points: a rotation changes the circle's size, and the photo scales with it.
  const zoom = useSharedValue(1), x = useSharedValue(0), y = useSharedValue(0);
  // The drag's last event and the pinch's start while each is active; null when it is not.
  const panned = useSharedValue<PhotoPanReading | null>(null), pinched = useSharedValue<PhotoPinchStart | null>(null);
  // A finger lost with the window reports no end, and settle would wait for it from then on.
  useEffect(() => { if (!shown) { panned.value = null; pinched.value = null; } }, [panned, pinched, shown]);
  const [measuredStage, setStage] = useState(false);
  // Before the first paint: from onLayout alone the photo was drawn unmasked first (2026-12-23).
  const stageRef = useRef<ComponentRef<typeof View>>(null);
  useMeasureBeforePaint(stageRef, !measuredStage, () => setStage(true));

  // Worklet copy of clampCircularPhotoCrop (the contract function is plain JS and cannot run on the UI thread).
  const settle = () => {
    "worklet";
    // The gesture that ends first leaves the photo to the other one; its end settles both.
    if (panned.value !== null || pinched.value !== null) return;
    const z = Math.min(maxZoom, Math.max(1, zoom.value));
    const limitX = Math.max(0, (displayW * z / viewport - 1) / 2), limitY = Math.max(0, (displayH * z / viewport - 1) / 2);
    zoom.value = withTiming(z);
    x.value = withTiming(Math.min(limitX, Math.max(-limitX, x.value)));
    y.value = withTiming(Math.min(limitY, Math.max(-limitY, y.value)));
  };
  const place = (photo: CircularPhotoCropState) => {
    "worklet";
    zoom.value = photo.zoom; x.value = photo.x / viewport; y.value = photo.y / viewport;
  };
  const placed = (): CircularPhotoCropState => {
    "worklet";
    return { zoom: zoom.value, x: x.value * viewport, y: y.value * viewport };
  };
  const pan = Gesture.Pan()
    .onStart(event => { panned.value = { x: event.translationX, y: event.translationY, pointers: event.numberOfPointers }; })
    .onUpdate(event => {
      const next = { x: event.translationX, y: event.translationY, pointers: event.numberOfPointers };
      place(panCircularPhoto(placed(), panned.value ?? next, next));
      panned.value = next;
    })
    .onEnd(() => { panned.value = null; settle(); });
  const pinch = Gesture.Pinch()
    .onStart(event => { pinched.value = { zoom: zoom.value, scale: event.scale }; })
    .onUpdate(event => {
      if (pinched.value === null) return;
      place(pinchCircularPhoto(placed(), pinched.value, event.scale, maxZoom));
    })
    .onEnd(() => { pinched.value = null; settle(); });
  const photoStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * viewport }, { translateY: y.value * viewport }, { scale: zoom.value }] }));
  // A ring this wide covers the stage around the circle; its inner edge is the circle (no SVG peer needed).
  const ring = Math.max(width, height);

  return <WindowModal visible={shown} transparent={false} animationType="fade" onRequestClose={() => { if (!busy) onCancel(); }} statusBarTranslucent>
    <OverlayGround><GestureHandlerRootView style={{ flex: 1, backgroundColor: "#000000" }}>
      {/* The black runs under the status bar in every theme, and a window keeps the app's dark glyphs (2026-12-25 Spint, Android). */}
      <WindowStatusBar barStyle="light-content" />
      <View style={{ flex: 1, paddingTop: safeAreaInsets.top, paddingBottom: safeAreaInsets.bottom }}>
        <View style={{ paddingHorizontal: circularPhotoCropRecipe.gutter, paddingVertical: 12 }}>
          <Text variant="title" align="center" accessibilityRole="header">{title}</Text>
        </View>
        <GestureDetector gesture={Gesture.Simultaneous(pan, pinch)}>
          <View ref={stageRef} style={{ flex: 1, alignItems: "center", justifyContent: "center", overflow: "hidden" }} onLayout={() => setStage(true)}
            accessible accessibilityLabel={hint ?? title}>
            <Animated.View style={[{ width: displayW, height: displayH }, photoStyle]} pointerEvents="none">
              <Image source={{ uri: source.uri }} style={{ width: displayW, height: displayH }} accessible={false} />
            </Animated.View>
            {measuredStage ? <View pointerEvents="none" style={{
              position: "absolute", width: viewport + ring * 2, height: viewport + ring * 2, borderRadius: viewport / 2 + ring,
              borderWidth: ring, borderColor: `rgba(0,0,0,${circularPhotoCropRecipe.maskOpacity})`,
            }} /> : null}
            <View pointerEvents="none" style={{ position: "absolute", width: viewport, height: viewport, borderRadius: viewport / 2,
              borderWidth: circularPhotoCropRecipe.ringWidth, borderColor: "rgba(255,255,255,0.7)" }} />
          </View>
        </GestureDetector>
        <View style={{ paddingHorizontal: circularPhotoCropRecipe.gutter, paddingTop: 12 }}><Stack gap="sm">
          {hint ? <Text variant="caption" tone="muted" align="center">{hint}</Text> : null}
          <Stack axis="inline" gap="sm">
            <View style={{ flex: 1 }}><Button tone="secondary" fullWidth disabled={busy} onPress={onCancel}>{cancelLabel}</Button></View>
            <View style={{ flex: 1 }}><Button tone="primary" fullWidth loading={busy} disabled={busy}
              onPress={() => { if (!departedRef.current) onConfirm(resolveCircularPhotoCrop(placed(), source.width, source.height, viewport)); }}>
              {confirmLabel}
            </Button></View>
          </Stack>
        </Stack></View>
      </View>
    </GestureHandlerRootView></OverlayGround>
  </WindowModal>;
}
