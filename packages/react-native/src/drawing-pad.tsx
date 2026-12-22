import { memo, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";
import Eraser from "lucide-react-native/icons/eraser";
import Undo2 from "lucide-react-native/icons/undo-2";
import { spacing } from "@hjmds/design-contracts/foundations";
import {
  appendDrawingStroke, decodeDrawing, drawingPadInkColors, drawingPadPaper, drawingPadRecipe, drawingStrokePath, undoDrawingStroke, type DrawingInk, type DrawingPadInk, type DrawingPadStroke,
} from "@hjmds/design-contracts/components/drawing-pad";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { IconButton } from "./actions.js";
import { ColorSwatchPicker } from "./color-picker.js";
import { OwnedTouch } from "./internal/owned-touch.js";
import { useHjmNativeTheme } from "./provider.js";

export type { DrawingInk };
const inkColor = (ink: DrawingPadInk): string => (ink === "eraser" ? drawingPadPaper : drawingPadInkColors[ink]);

function Stroke({ stroke }: Readonly<{ stroke: DrawingPadStroke }>) {
  return <Path d={drawingStrokePath(stroke.points)} stroke={inkColor(stroke.ink)} fill="none" strokeLinecap="round" strokeLinejoin="round"
    strokeWidth={stroke.ink === "eraser" ? drawingPadRecipe.width.eraser : drawingPadRecipe.width.ink} />;
}

/** The finished strokes. Drawing a new one does not redraw them. */
const Strokes = memo(function Strokes({ value }: Readonly<{ value: string }>) {
  const strokes = useMemo(() => decodeDrawing(value), [value]);
  return <>{strokes.map((stroke, index) => <Stroke key={index} stroke={stroke} />)}</>;
});

const viewBox = `0 0 ${drawingPadRecipe.grid} ${drawingPadRecipe.grid}`;

export type DrawingViewProps = Readonly<{
  /** Accessible name of the picture. */
  label: string;
  /** What DrawingPad gave to `onValueChange`. */
  value: string;
  /** Canonical layout-only placement: give a width; the picture is square. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/** DrawingView (beta): a drawing shown small in a row or large on a page. Not a press target. */
export function DrawingView({ label, value, layoutStyle }: DrawingViewProps) {
  const theme = useHjmNativeTheme();
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} pointerEvents="none"
      style={[{ width: "100%", aspectRatio: 1, overflow: "hidden", borderRadius: theme.tokens.radius.sm, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: drawingPadPaper }, layoutStyle]}>
      <Svg width="100%" height="100%" viewBox={viewBox}><Strokes value={value} /></Svg>
    </View>
  );
}

export type DrawingPadProps = Readonly<{
  /** Accessible name of the pad. */
  label: string;
  /** The drawing as one string; `""` is an empty pad. Store it as it is. */
  value: string;
  /** Once a stroke is finished or undone, not while the finger moves. */
  onValueChange: (value: string) => void;
  /** Pen colours in order, each with its name. The first is picked at the start. */
  inks: readonly Readonly<{ ink: DrawingInk; label: string }>[];
  labels: Readonly<{ inks: string; eraser: string; undo: string }>;
  /** Longest `value` the product can store. A stroke that would pass it is not added. Default 8,000. */
  maxLength?: number;
  /** A stroke was refused for `maxLength`: tell the person the page is full. */
  onFull?: () => void;
  disabled?: boolean;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/**
 * DrawingPad (beta): a square pad drawn on with a finger, with its colours, eraser and undo below. The eraser paints the
 * paper colour and is undone like a stroke. For a full-screen editor that exports a photo use DrawingEditor.
 */
export function DrawingPad({ label, value, onValueChange, inks, labels, maxLength = drawingPadRecipe.defaultMaxLength, onFull, disabled = false, layoutStyle }: DrawingPadProps) {
  if (inks.length === 0) throw new TypeError("DrawingPad requires at least one ink");
  const theme = useHjmNativeTheme();
  const [ink, setInk] = useState<DrawingInk>(inks[0]!.ink);
  const [erasing, setErasing] = useState(false);
  const [draft, setDraft] = useState<DrawingPadStroke | null>(null);
  const active = useRef<DrawingPadStroke | null>(null);
  const size = useRef(0);

  const point = (touch: Readonly<{ x: number; y: number }>): readonly [number, number] => {
    const scale = drawingPadRecipe.grid / Math.max(size.current, 1);
    const clamp = (at: number) => Math.max(0, Math.min(drawingPadRecipe.grid - 1, Math.round(at * scale)));
    return [clamp(touch.x), clamp(touch.y)];
  };
  const finish = () => {
    const stroke = active.current;
    active.current = null;
    setDraft(null);
    if (stroke === null) return;
    const next = appendDrawingStroke(value, stroke, maxLength);
    if (next === null) onFull?.();
    else onValueChange(next);
  };

  const byColor = new Map(inks.map((entry) => [inkColor(entry.ink), entry] as const));
  return (
    <View style={[{ alignSelf: "center", width: "100%", maxWidth: drawingPadRecipe.maxSize, gap: spacing.sm }, layoutStyle]}>
      <OwnedTouch disabled={disabled} onEnd={finish}
        onDown={(at) => { active.current = { ink: erasing ? "eraser" : ink, points: [point(at)] }; setDraft(active.current); }}
        onMove={(at) => {
          if (!active.current) return;
          active.current = { ...active.current, points: [...active.current.points, point(at)] };
          setDraft(active.current);
        }}>
        <View accessible accessibilityRole="image" accessibilityLabel={label} collapsable={false}
          style={{ width: "100%", aspectRatio: 1, overflow: "hidden", borderRadius: theme.tokens.radius.md, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: drawingPadPaper }}
          onLayout={(event) => { size.current = event.nativeEvent.layout.width; }}>
          <Svg pointerEvents="none" width="100%" height="100%" viewBox={viewBox}>
            <Strokes value={value} />
            {draft ? <Stroke stroke={draft} /> : null}
          </Svg>
        </View>
      </OwnedTouch>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xxs }}>
        <ColorSwatchPicker label={labels.inks} labelVisibility="hidden" layout="scroll" layoutStyle={{ flex: 1 }} disabled={disabled}
          colors={[...byColor.keys()]} value={erasing ? null : inkColor(ink)} getColorLabel={(color) => byColor.get(color)?.label ?? color}
          onValueChange={(color) => { const picked = byColor.get(color); if (picked) { setInk(picked.ink); setErasing(false); } }} />
        <IconButton label={labels.eraser} tone={erasing ? "primary" : "ghost"} selected={erasing} disabled={disabled} onPress={() => setErasing((on) => !on)}><Eraser /></IconButton>
        <IconButton label={labels.undo} tone="ghost" disabled={disabled || value === ""} onPress={() => onValueChange(undoDrawingStroke(value))}><Undo2 /></IconButton>
      </View>
    </View>
  );
}
