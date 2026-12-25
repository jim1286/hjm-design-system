import { memo, useImperativeHandle, useMemo, useRef, useState, type Ref } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Path, Text as SvgText } from "react-native-svg";
import Eraser from "lucide-react-native/icons/eraser";
import Undo2 from "lucide-react-native/icons/undo-2";
import { spacing } from "@hjmds/design-contracts/foundations";
import {
  appendDrawingStroke, decodeDrawing, drawingPadInkColors, drawingPadPaper, drawingPadRecipe, drawingPoint, drawingShapeHeight, drawingShapeOr, drawingStrokePath,
  readDrawingShape, resolveDrawingGuide, undoDrawingStroke, type DrawingGuide, type DrawingInk, type DrawingPadInk, type DrawingPadStroke, type DrawingShape,
} from "@hjmds/design-contracts/components/drawing-pad";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { IconButton } from "./actions.js";
import { ColorSwatchPicker } from "./color-picker.js";
import { SlotGlyph } from "./internal/lucide-glyph.js";
import { OwnedTouch } from "./internal/owned-touch.js";
import { useHjmTextFace } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";

export type { DrawingGuide, DrawingInk, DrawingShape };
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

type DraftHandle = Readonly<{ show: (stroke: DrawingPadStroke | null) => void }>;

/** The stroke under the finger holds its own state, so a move redraws one path and not the pad, its guide or its colours. */
function Draft({ handle }: Readonly<{ handle: Ref<DraftHandle> }>) {
  const [stroke, show] = useState<DrawingPadStroke | null>(null);
  useImperativeHandle(handle, () => ({ show }), []);
  return stroke ? <Stroke stroke={stroke} /> : null;
}

const viewBox = (shape: DrawingShape) => `0 0 ${drawingPadRecipe.grid} ${drawingShapeHeight(shape)}`;

/** Faint letters and lines in their own layer over the ink: the eraser paints paper below it and cannot reach them. */
const GuideLayer = memo(function GuideLayer({ guide, shape }: Readonly<{ guide: DrawingGuide | undefined; shape: DrawingShape }>) {
  const face = useHjmTextFace();
  const marks = resolveDrawingGuide(guide, shape);
  if (marks === null) return null;
  const { ink, letter, line, cross } = drawingPadRecipe.guide;
  const color = drawingPadInkColors[ink];
  return (
    <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox={viewBox(shape)}>
      {marks.crosses === "" ? null : <Path d={marks.crosses} fill="none" stroke={color} strokeWidth={cross.width} strokeDasharray={[...cross.dash]} strokeOpacity={cross.opacity} />}
      <Path d={marks.lines} fill="none" stroke={color} strokeWidth={line.width} strokeOpacity={line.opacity} />
      {marks.letters.map((mark, index) => (
        <SvgText key={index} x={mark.x} y={mark.y} textAnchor="middle" fontSize={mark.fontSize} fill={color} fillOpacity={letter.opacity}
          {...(face.fontFamily ? { fontFamily: face.fontFamily } : {})} {...(face.fontWeight ? { fontWeight: face.fontWeight } : {})}>{mark.text}</SvgText>
      ))}
    </Svg>
  );
  // The product writes the guide inline, so a new object with the same content must not redraw a hundred letters.
}, (a, b) => a.shape === b.shape && JSON.stringify(a.guide) === JSON.stringify(b.guide));

/** A screen reader hears the letters to trace. Boxes and squares stay silent: they say nothing about what to write. */
const guideReading = (guide: DrawingGuide | undefined) => (guide?.kind === "letters" && guide.text ? { accessibilityValue: { text: guide.text } } : {});

export type DrawingViewProps = Readonly<{
  /** Accessible name of the picture. */
  label: string;
  /** What DrawingPad gave to `onValueChange`. It knows its own shape. */
  value: string;
  /** The guide it was drawn on, to show it too. Default none: only the strokes. */
  guide?: DrawingGuide | undefined;
  /** Canonical layout-only placement: give a width; the height follows the drawing's shape. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/** DrawingView (beta): a drawing shown small in a row or large on a page. Not a press target. */
export function DrawingView({ label, value, guide, layoutStyle }: DrawingViewProps) {
  const theme = useHjmNativeTheme();
  const shape = readDrawingShape(value);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} {...guideReading(guide)} pointerEvents="none"
      style={[{ width: "100%", aspectRatio: drawingPadRecipe.shapes[shape], overflow: "hidden", borderRadius: theme.tokens.radius.sm, borderWidth: drawingPadRecipe.border, borderColor: theme.colors.border, backgroundColor: drawingPadPaper }, layoutStyle]}>
      <Svg width="100%" height="100%" viewBox={viewBox(shape)}><Strokes value={value} /></Svg>
      <GuideLayer guide={guide} shape={shape} />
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
  /** Paper of an empty pad. A drawing keeps the shape it was started on. Default `"square"`. */
  shape?: DrawingShape | undefined;
  /** Letters, boxes or squares to draw on. Default none. */
  guide?: DrawingGuide | undefined;
  /** Longest `value` the product can store. A stroke that would pass it is not added. Default 8,000. */
  maxLength?: number;
  /** A stroke was refused for `maxLength`: tell the person the page is full. */
  onFull?: () => void;
  /** Default `false`. */
  disabled?: boolean;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/**
 * DrawingPad (beta): a pad drawn or written on with a finger, with its colours, eraser and undo below. The eraser paints the
 * paper colour and is undone like a stroke; a guide lies over the ink, so it stays. For a full-screen editor that exports a
 * photo use DrawingEditor.
 */
export function DrawingPad({ label, value, onValueChange, inks, labels, shape, guide, maxLength = drawingPadRecipe.defaultMaxLength, onFull, disabled = false, layoutStyle }: DrawingPadProps) {
  if (inks.length === 0) throw new TypeError("DrawingPad requires at least one ink");
  const theme = useHjmNativeTheme();
  const [ink, setInk] = useState<DrawingInk>(inks[0]!.ink);
  const [erasing, setErasing] = useState(false);
  const paper = value === "" ? drawingShapeOr(shape) : readDrawingShape(value);
  const draft = useRef<DraftHandle>(null);
  const active = useRef<Readonly<{ shape: DrawingShape; stroke: DrawingPadStroke }> | null>(null);
  const size = useRef(0);

  const draw = (stroke: DrawingPadStroke) => { active.current = { shape: paper, stroke }; draft.current?.show(stroke); };
  const finish = () => {
    const done = active.current;
    active.current = null;
    draft.current?.show(null);
    // Another drawing with another shape came in under the finger: these points mean something else on it.
    if (done === null || done.shape !== paper) return;
    const next = appendDrawingStroke(value, done.stroke, maxLength, paper);
    if (next === null) onFull?.();
    else onValueChange(next);
  };

  const byColor = new Map(inks.map((entry) => [inkColor(entry.ink), entry] as const));
  return (
    <View style={[{ alignSelf: "center", width: "100%", maxWidth: paper === "square" ? drawingPadRecipe.maxSize : drawingPadRecipe.wideMaxSize, gap: spacing.sm }, layoutStyle]}>
      <OwnedTouch disabled={disabled} onEnd={finish}
        onDown={(at) => draw({ ink: erasing ? "eraser" : ink, points: [drawingPoint(at, size.current, paper)] })}
        onMove={(at) => {
          const now = active.current;
          if (now === null || now.shape !== paper) return;
          draw({ ...now.stroke, points: [...now.stroke.points, drawingPoint(at, size.current, paper)] });
        }}>
        <View accessible accessibilityRole="image" accessibilityLabel={label} {...guideReading(guide)} collapsable={false}
          style={{ width: "100%", overflow: "hidden", borderRadius: theme.tokens.radius.md, borderWidth: drawingPadRecipe.border, borderColor: theme.colors.border, backgroundColor: drawingPadPaper }}
          onLayout={(event) => { size.current = event.nativeEvent.layout.width; }}>
          {/* The ratio belongs inside the border: on the outer edge a wide pad's inside is flatter than its grid, and the
              drawing shrinks away from the finger. */}
          <View pointerEvents="none" style={{ width: "100%", aspectRatio: drawingPadRecipe.shapes[paper] }}>
            <Svg pointerEvents="none" width="100%" height="100%" viewBox={viewBox(paper)}>
              <Strokes value={value} />
              <Draft handle={draft} />
            </Svg>
            <GuideLayer guide={guide} shape={paper} />
          </View>
        </View>
      </OwnedTouch>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xxs }}>
        <ColorSwatchPicker label={labels.inks} labelVisibility="hidden" layout="scroll" layoutStyle={{ flex: 1 }} disabled={disabled}
          colors={[...byColor.keys()]} value={erasing ? null : inkColor(ink)} getColorLabel={(color) => byColor.get(color)?.label ?? color}
          onValueChange={(color) => { const picked = byColor.get(color); if (picked) { setInk(picked.ink); setErasing(false); } }} />
        <IconButton label={labels.eraser} tone={erasing ? "primary" : "ghost"} selected={erasing} disabled={disabled} onPress={() => setErasing((on) => !on)}><SlotGlyph icon={Eraser} /></IconButton>
        <IconButton label={labels.undo} tone="ghost" disabled={disabled || value === ""} onPress={() => onValueChange(undoDrawingStroke(value))}><SlotGlyph icon={Undo2} /></IconButton>
      </View>
    </View>
  );
}
