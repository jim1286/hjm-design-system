import { useEffect, useMemo, useRef, useState, type ReactNode, type ComponentRef } from "react";
import { Animated, AppState, PixelRatio, Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Svg, { Path } from "react-native-svg";
import { cardRecipe } from "@hjmds/design-contracts/components/card";
import { PAPER_INSETS, paperPieceRecipe, resolvePaperOutline, type PaperShape, type PaperTear } from "@hjmds/design-contracts/components/paper-piece";
import { spacing } from "@hjmds/design-contracts/foundations";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { settleValue } from "./internal/settle-value.js";
import { useMeasureBeforePaint } from "./internal/use-measure-before-paint.js";
import { useHjmNativeTheme } from "./provider.js";

export type { PaperShape, PaperTear };

type PaperCommonProps = Readonly<{
  /** What is printed on the paper. It gives the piece its size. */
  children?: ReactNode;
  /** Colour of the paper and of its hairline. Default: the theme's surface and border. */
  fill?: string;
  line?: string;
  /** `none` prints up to the cut edge; the product then keeps clear of the notches, holes or teeth itself. */
  padding?: "default" | "none";
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;
type PaperActivationProps =
  /** The whole piece is one button. Its text is read through `label`; commands go to `headAction` and `stubAction`. */
  | Readonly<{ onActivate: () => void; label: string; hint?: string }>
  | Readonly<{ onActivate?: never; label?: never; hint?: never }>;
type PaperPartsProps =
  | Readonly<{
      shape: "ticket";
      /** Printed across the top, clipped to the paper's corners. */
      head?: ReactNode;
      /** Picture or colour under the head, `headAction` included. */
      headBackdrop?: ReactNode;
      /** A command at the head's end, reached on its own. */
      headAction?: ReactNode;
      /** The part beyond the tear line. Without it the ticket has no notches. */
      stub?: ReactNode;
      /** A command at the stub's end, reached on its own. */
      stubAction?: ReactNode;
      /** Default `horizontal`: the stub is below. `vertical`: at the end side. */
      tear?: PaperTear;
      /** The stub is off. Turning true tears it; a piece mounted torn simply lies there. */
      torn?: boolean;
      /** The moment the stub comes off, once a tear: the product's haptic. */
      onTorn?: () => void;
    }>
  | Readonly<{
      shape: "stamp" | "receipt";
      head?: never; headBackdrop?: never; headAction?: never; stub?: never; stubAction?: never; tear?: never; torn?: never; onTorn?: never;
    }>;
export type PaperPieceProps = PaperCommonProps & PaperActivationProps & PaperPartsProps;

type Size = Readonly<{ width: number; height: number }>;
// What is printed on a piece that is one button: the button under it takes the press and speaks for it.
const printed = { pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" } as const;

/**
 * PaperPiece (beta): a ticket with a tear-off stub, a perforated stamp or a toothed receipt. A View border is drawn over its
 * children on iOS, so no child can open a notch in it; one SVG path carries the fill and the hairline instead, and what
 * lies behind shows through the cuts. Nothing casts a shadow, so nothing is clipped. Everything printed is the product's.
 */
export function PaperPiece({
  children, shape, fill, line, padding = "default", layoutStyle, onActivate, label, hint,
  head, headBackdrop, headAction, stub, stubAction, tear = "horizontal", torn = false, onTorn,
}: PaperPieceProps) {
  const { colors, environment, tokens } = useHjmNativeTheme();
  const { line: hairline, ticket, torn: fall } = paperPieceRecipe;
  const upright = tear === "vertical";
  const hasHead = head !== undefined || headAction !== undefined;
  const hasStub = stub !== undefined || stubAction !== undefined;
  const corner = tokens.radius.lg;

  const root = useRef<ComponentRef<typeof View>>(null), body = useRef<ComponentRef<typeof View>>(null), laidOut = useRef({ root: false, body: false });
  const [size, setSize] = useState<Size | null>(null);
  const [bodySize, setBodySize] = useState<Size | null>(null);
  const keep = (next: Size) => (now: Size | null) => (now?.width === next.width && now.height === next.height ? now : { width: next.width, height: next.height });
  useMeasureBeforePaint(root, () => !laidOut.current.root, (frame) => setSize(keep(frame)));
  useMeasureBeforePaint(body, () => hasStub && !laidOut.current.body, (frame) => setBodySize(keep(frame)));
  const onRootLayout = ({ nativeEvent: { layout } }: LayoutChangeEvent) => { laidOut.current.root = true; setSize(keep(layout)); };
  const onBodyLayout = ({ nativeEvent: { layout } }: LayoutChangeEvent) => { laidOut.current.body = true; setBodySize(keep(layout)); };

  const extent = hasStub && bodySize ? (upright ? bodySize.width : bodySize.height) : null;
  const paths = useMemo(() => {
    if (!size) return null;
    const rtl = upright && environment.direction === "rtl";
    // The line's edges, not its centre, belong on the pixel grid: centred on a pixel, a 1pt line bleeds to both sides.
    const splitAt = extent === null ? null : PixelRatio.roundToNearestPixel((rtl ? size.width - extent : extent) - hairline / 2) + hairline / 2;
    const drawn = resolvePaperOutline(shape, size.width, size.height, { splitAt, tear, corner });
    if (!drawn) return null;
    return { outline: drawn.outline, tearLine: drawn.tear?.line, body: rtl ? drawn.tear?.second : drawn.tear?.first, stub: rtl ? drawn.tear?.first : drawn.tear?.second };
  }, [corner, environment.direction, extent, hairline, shape, size, tear, upright]);

  const [drop] = useState(() => new Animated.Value(torn ? 1 : 0));
  const wasTorn = useRef(torn);
  const latest = useRef({ onTorn, reduced: environment.reducedMotion });
  latest.current = { onTorn, reduced: environment.reducedMotion };
  useEffect(() => {
    const tears = torn && !wasTorn.current;
    wasTorn.current = torn;
    if (!tears) { settleValue(drop, torn ? 1 : 0); return; }
    latest.current.onTorn?.();
    if (latest.current.reduced || AppState.currentState !== "active") { settleValue(drop, 1); return; }
    const falling = Animated.spring(drop, { toValue: 1, ...fall.spring, useNativeDriver: true });
    falling.start();
    const app = AppState.addEventListener("change", (state) => { if (state !== "active") { falling.stop(); settleValue(drop, 1); } });
    return () => { falling.stop(); app.remove(); };
  }, [drop, fall, torn]);

  const [pressed, setPressed] = useState(false);
  const covered = onActivate ? printed : null;
  const dim = { opacity: pressed ? cardRecipe.interaction.pressedOpacity : 1 };
  const ink = { fill: fill ?? colors.surface, stroke: line ?? colors.border, strokeWidth: hairline };
  const stubPath = torn ? paths?.stub : undefined;
  const tearLine = torn ? undefined : paths?.tearLine;
  const outline = stubPath === undefined ? paths?.outline : paths?.body;
  const inset = PAPER_INSETS[shape];
  const room = (edges: Readonly<{ top: number; bottom: number; start: number; end: number }>) => (padding === "none" ? null
    : { paddingTop: edges.top, paddingBottom: edges.bottom, paddingStart: edges.start, paddingEnd: edges.end });
  const beside = ticket.notch + spacing.xs;
  const away = upright ? (environment.direction === "rtl" ? -fall.distance : fall.distance) : fall.distance;
  const slide = drop.interpolate({ inputRange: [0, 1], outputRange: [0, away] });
  const turn = drop.interpolate({ inputRange: [0, 1], outputRange: ["0deg", `${fall.rotate}deg`] });

  return (
    <View ref={root} collapsable={false} onLayout={onRootLayout} style={[{ direction: environment.direction, flexDirection: upright ? "row" : "column" }, layoutStyle]}>
      {/* Percentages, not the measured numbers: react-native-svg runs numeric sizes through parseInt, so a 252.67pt ticket
          got a 252pt canvas and its bottom line lost up to two pixels (Unairplane, 2026-12-23). */}
      {outline === undefined ? null : <View pointerEvents="none" style={[StyleSheet.absoluteFill, dim]}>
        <Svg width="100%" height="100%">
          <Path d={outline} {...ink} />
          {tearLine === undefined ? null : <Path d={tearLine} fill="none" stroke={ink.stroke} strokeWidth={hairline} strokeDasharray={[...ticket.dash]} />}
        </Svg>
      </View>}
      {/* Under the print, which lets presses through: the commands beside it stay targets of their own for a screen reader. */}
      {onActivate ? <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint}
        onPress={onActivate} onPressIn={() => setPressed(true)} onPressOut={() => setPressed(false)} style={StyleSheet.absoluteFill} /> : null}
      <View ref={body} collapsable={false} onLayout={onBodyLayout} pointerEvents="box-none" style={upright ? { flex: 1 } : null}>
        {hasHead || headBackdrop !== undefined ? <View pointerEvents="box-none" style={[{ margin: hairline, overflow: "hidden", borderTopStartRadius: corner - hairline,
          borderTopEndRadius: upright && hasStub ? 0 : corner - hairline }, upright && hasStub ? { marginEnd: 0 } : null]}>
          {headBackdrop === undefined ? null : <View {...printed} style={[StyleSheet.absoluteFill, dim]}>{headBackdrop}</View>}
          <View pointerEvents="box-none" style={[{ flexDirection: "row", alignItems: "center", gap: spacing.xs },
            room({ top: spacing.xs, bottom: spacing.xs, start: inset.left - hairline, end: inset.right - hairline })]}>
            <View {...covered} style={[{ flex: 1 }, dim]}>{head}</View>
            {headAction}
          </View>
        </View> : null}
        <View {...covered} style={[upright ? { flexGrow: 1 } : null, room({
          top: hasHead ? spacing.sm : inset.top, bottom: hasStub && !upright ? beside : inset.bottom,
          start: inset.left, end: hasStub && upright ? beside : inset.right }), dim]}>{children}</View>
      </View>
      {hasStub ? <Animated.View pointerEvents="box-none" style={{ transform: [upright ? { translateX: slide } : { translateY: slide }, { rotate: turn }] }}>
        {/* The stub's own paper, in the coordinates of the whole piece. */}
        {stubPath !== undefined && size && extent !== null ? <View pointerEvents="none" style={[{ position: "absolute", width: size.width, height: size.height }, upright ? { top: 0, start: -extent } : { top: -extent, start: 0 }, dim]}>
          <Svg width="100%" height="100%"><Path d={stubPath} {...ink} /></Svg>
        </View> : null}
        <View pointerEvents="box-none" style={[{ flexDirection: "row", alignItems: "center", gap: spacing.sm }, upright ? { flexGrow: 1 } : null, room({
          top: upright ? inset.top : beside, bottom: inset.bottom, start: upright ? beside : inset.left, end: inset.right })]}>
          {stub === undefined ? null : <View {...covered} style={[upright ? null : { flex: 1 }, dim]}>{stub}</View>}
          {stubAction === undefined ? null : <View style={stub === undefined ? { flex: 1 } : { flexShrink: 0 }}>{stubAction}</View>}
        </View>
      </Animated.View> : null}
    </View>
  );
}
