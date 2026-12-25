import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, View } from "react-native";
import ArrowDown from "lucide-react-native/icons/arrow-down";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import ArrowUp from "lucide-react-native/icons/arrow-up";
import { spacing } from "@hjmds/design-contracts/foundations";
import { resolveSwipeAreaDirection, swipeAreaDirections, swipeAreaRecipe, type SwipeAreaDirection } from "@hjmds/design-contracts/components/swipe-area";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { IconButton } from "./actions.js";
import { SlotGlyph } from "./internal/lucide-glyph.js";
import { OwnedTouch } from "./internal/owned-touch.js";

export type { SwipeAreaDirection };
export type SwipeAreaProps = Readonly<{
  children: ReactNode;
  /** Once a touch, as soon as the finger has gone far enough; the finger need not lift. */
  onSwipe: (direction: SwipeAreaDirection) => void;
  /** Names of the four arrow buttons a screen reader gets, since it cannot swipe the board. */
  directionLabels: Readonly<Record<SwipeAreaDirection, string>>;
  disabled?: boolean;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

const glyphs = { up: ArrowUp, left: ArrowLeft, down: ArrowDown, right: ArrowRight } as const;

/**
 * SwipeArea (beta): a board moved by swiping anywhere on it. It owns the touch
 * (internal/owned-touch.tsx), so a scrolling body around it stays still; put display-only content inside. With
 * a screen reader on, four arrow buttons below do the same.
 */
export function SwipeArea({ children, onSwipe, directionLabels, disabled = false, layoutStyle }: SwipeAreaProps) {
  const start = useRef<Readonly<{ x: number; y: number }> | null>(null);
  const [screenReader, setScreenReader] = useState(false);
  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isScreenReaderEnabled().then((enabled) => { if (mounted) setScreenReader(enabled); }, () => {});
    const subscription = AccessibilityInfo.addEventListener("screenReaderChanged", setScreenReader);
    return () => { mounted = false; subscription.remove(); };
  }, []);
  const move = (at: Readonly<{ x: number; y: number }>) => {
    const from = start.current;
    if (from === null || disabled) return;
    const direction = resolveSwipeAreaDirection(at.x - from.x, at.y - from.y);
    if (direction === null) return;
    // One swipe a touch: the next move waits for a new touch.
    start.current = null;
    onSwipe(direction);
  };
  return (
    <View style={[{ gap: spacing[swipeAreaRecipe.gap] }, layoutStyle]}>
      <OwnedTouch disabled={disabled} onDown={(at) => { start.current = at; }} onMove={move} onEnd={() => { start.current = null; }}>
        <View collapsable={false}>{children}</View>
      </OwnedTouch>
      {screenReader ? (
        <View style={{ flexDirection: "row", justifyContent: "center", gap: spacing[swipeAreaRecipe.gap] }}>
          {swipeAreaDirections.map((direction) => (
            <IconButton key={direction} label={directionLabels[direction]} tone="secondary" disabled={disabled} onPress={() => onSwipe(direction)}><SlotGlyph icon={glyphs[direction]} /></IconButton>
          ))}
        </View>
      ) : null}
    </View>
  );
}
