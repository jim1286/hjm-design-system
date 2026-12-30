import { memo, useEffect, useId, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import { Animated, Easing, Platform, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Svg, { Defs, G, Mask, Path, Rect, Text as SvgText } from "react-native-svg";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import {
  resolveScratchGrid, resolveScratchLabelSize, scratchedCells, scratchPath, scratchRevealRecipe, validateScratchReveal,
  type ScratchGrid, type ScratchPoint, type ScratchRevealTone,
} from "@hjmds/design-contracts/components/scratch-reveal";
import { easing, fontWeight, motion } from "@hjmds/design-contracts/foundations";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { OwnedTouch } from "./internal/owned-touch.js";
import { useHjmTextFace } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";

export type { ScratchRevealTone };

export type ScratchRevealProps = Readonly<{
  /** What is under the cover. It gives the size. Not touched and not read while covered. */
  children: ReactNode;
  /** One short line on the cover ("긁어 보세요"). */
  label: string;
  /** `false`: covered. Back to `false` puts a whole cover on again. */
  revealed: boolean;
  /** Enough is scratched, once a cover, or a screen reader opened it. Set `revealed` to `true`. */
  onReveal: () => void;
  /** Share of the cover to scratch, above 0 and at most 1. Default 0.5. */
  revealAt?: number;
  /** Default `"brand"`. */
  tone?: ScratchRevealTone;
  /** Accessible name of the cover, a button that opens it without scratching. Default `label`. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** Default `false`. */
  disabled?: boolean;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/**
 * ScratchReveal (beta): a cover rubbed off with a finger to see what is under it. Controlled: the product owns `revealed`.
 * Once enough is gone it asks once, and the rest fades away. For a press that turns a card over use FlipCard.
 */
export function ScratchReveal({ children, label, revealed, onReveal, revealAt = scratchRevealRecipe.revealAt, tone = "brand", accessibilityLabel = label, accessibilityHint, disabled = false, layoutStyle }: ScratchRevealProps) {
  validateScratchReveal({ label, accessibilityLabel, revealAt });
  const { environment, palette, tokens } = useHjmNativeTheme();
  // `gone`: the cover has faded and is not drawn. `round` gives a new cover its own scratches.
  const [state, setState] = useState({ revealed, gone: revealed, round: 0 });
  if (state.revealed !== revealed) setState({ revealed, gone: false, round: revealed ? state.round : state.round + 1 });
  const [size, setSize] = useState<Readonly<{ width: number; height: number }> | null>(null);
  const measure = ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    const width = Math.round(layout.width), height = Math.round(layout.height);
    setSize((now) => (width <= 0 || height <= 0 ? null : now?.width === width && now.height === height ? now : { width, height }));
  };
  const colors = scratchRevealRecipe.tones[tone];
  return (
    <View onLayout={measure} style={[{ width: "100%", overflow: "hidden", borderRadius: tokens.radius.lg }, layoutStyle]}>
      <View pointerEvents={revealed ? "auto" : "none"} accessibilityElementsHidden={!revealed} importantForAccessibility={revealed ? "auto" : "no-hide-descendants"}>
        {children}
      </View>
      {state.gone ? null : (
        // Another size is another cover: the scratches were counted on the old one.
        <Cover key={`${state.round}-${size?.width}-${size?.height}`} size={size} label={label} revealAt={revealAt} revealed={revealed} disabled={disabled} reducedMotion={environment.reducedMotion}
          background={resolveColorReference(colors.background, palette)} content={resolveColorReference(colors.content, palette)}
          accessibilityLabel={accessibilityLabel} accessibilityHint={accessibilityHint} onReveal={onReveal}
          onGone={() => setState((now) => (now.revealed ? { ...now, gone: true } : now))} />
      )}
    </View>
  );
}

type CoverProps = Readonly<{
  size: Readonly<{ width: number; height: number }> | null;
  label: string; revealAt: number; revealed: boolean; disabled: boolean; reducedMotion: boolean; background: string; content: string;
  accessibilityLabel: string; accessibilityHint: string | undefined; onReveal: () => void; onGone: () => void;
}>;

const activateAction = [{ name: "activate" }];

function Cover({ size, label, revealAt, revealed, disabled, reducedMotion, background, content, accessibilityLabel, accessibilityHint, onReveal, onGone }: CoverProps) {
  const opacity = useRef(new Animated.Value(1)).current;
  const [grid] = useState(() => (size ? resolveScratchGrid(size.width, size.height) : null));
  const [scratched, setScratched] = useState(false);
  const marks = useRef<MarksHandle>(null);
  const touch = useRef({ cells: new Set<number>(), points: [] as ScratchPoint[], asked: false }).current;
  const gone = useRef(onGone);
  gone.current = onGone;

  useEffect(() => {
    if (!revealed) return;
    if (reducedMotion) { gone.current(); return; }
    const fade = Animated.timing(opacity, { toValue: 0, duration: motion.normal, easing: Easing.bezier(...easing.standard), useNativeDriver: true });
    fade.start(({ finished }) => { if (finished) gone.current(); });
    return () => fade.stop();
  }, [opacity, revealed, reducedMotion]);

  const scratch = (on: ScratchGrid, from: ScratchPoint, to: ScratchPoint) => {
    for (const cell of scratchedCells(on, from, to)) touch.cells.add(cell);
    if (touch.asked || touch.cells.size < revealAt * on.columns * on.rows) return;
    touch.asked = true;
    onReveal();
  };
  const down = (at: ScratchPoint) => {
    if (!grid || revealed) return;
    setScratched(true);
    touch.points = [at];
    marks.current?.draw(scratchPath(touch.points));
    scratch(grid, at, at);
  };
  const move = (at: ScratchPoint) => {
    const from = touch.points.at(-1);
    if (!grid || revealed || !from || Math.hypot(at.x - from.x, at.y - from.y) < scratchRevealRecipe.minMove) return;
    touch.points = [...touch.points, at];
    const path = scratchPath(touch.points);
    if (touch.points.length < scratchRevealRecipe.pathPoints) marks.current?.draw(path);
    else { marks.current?.finish(path); touch.points = [at]; }
    scratch(grid, from, at);
  };
  const end = () => {
    if (touch.points.length > 0) marks.current?.finish(scratchPath(touch.points));
    touch.points = [];
  };
  const open = () => { if (!disabled && !revealed) onReveal(); };

  return (
    <Animated.View accessible={!revealed} accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }} accessibilityElementsHidden={revealed} importantForAccessibility={revealed ? "no-hide-descendants" : "yes"}
      {...(Platform.OS === "ios" ? { onAccessibilityTap: open } : { accessibilityActions: activateAction, onAccessibilityAction: open })}
      pointerEvents={revealed ? "none" : "auto"} style={[StyleSheet.absoluteFill, { opacity }]}>
      {/* The masked cover is a picture that can arrive a frame late: until the first scratch a plain one lies under it. */}
      {scratched ? null : <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: background }]} />}
      {grid ? (
        <OwnedTouch disabled={disabled || revealed} onDown={down} onMove={move} onEnd={end}>
          <View collapsable={false} style={{ width: "100%", height: grid.height }}>
            <Picture grid={grid} label={label} background={background} content={content} marks={marks} />
          </View>
        </OwnedTouch>
      ) : null}
    </Animated.View>
  );
}

/** White keeps the cover and black takes it away: mask values, not colours anyone sees. */
const Picture = memo(function Picture({ grid, label, background, content, marks }: Readonly<{ grid: ScratchGrid; label: string; background: string; content: string; marks: Ref<MarksHandle> }>) {
  // `url(#…)` does not take the colons of a React id.
  const mask = `hjm-scratch-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const { tokens } = useHjmNativeTheme();
  const face = useHjmTextFace({ weight: fontWeight.semibold });
  const fontSize = resolveScratchLabelSize(label, grid, tokens.typography.title.fontSize);
  const whole = { x: 0, y: 0, width: grid.width, height: grid.height };
  return (
    <Svg pointerEvents="none" width={grid.width} height={grid.height}>
      <Defs>
        <Mask id={mask} maskUnits="userSpaceOnUse" {...whole}>
          <Rect {...whole} fill="white" />
          <Marks ref={marks} width={grid.brush} />
        </Mask>
      </Defs>
      <G mask={`url(#${mask})`}>
        <Rect {...whole} fill={background} />
        <SvgText x={grid.width / 2} y={grid.height / 2 + fontSize * 0.35} textAnchor="middle" fontSize={fontSize} fill={content}
          {...(face.fontFamily ? { fontFamily: face.fontFamily } : {})} {...(face.fontWeight ? { fontWeight: face.fontWeight } : {})}>{label}</SvgText>
      </G>
    </Svg>
  );
});

type MarksHandle = Readonly<{ draw: (path: string) => void; finish: (path: string) => void }>;

/** The scratches hold their own state, so a move sends the path under the finger again and nothing else. */
function Marks({ ref, width }: Readonly<{ ref: Ref<MarksHandle>; width: number }>) {
  const [paths, setPaths] = useState<Readonly<{ done: readonly string[]; draft: string }>>({ done: [], draft: "" });
  useImperativeHandle(ref, () => ({
    draw: (draft) => setPaths(({ done }) => ({ done, draft })),
    finish: (path) => setPaths(({ done }) => ({ done: [...done, path], draft: "" })),
  }), []);
  return <>{[...paths.done, paths.draft].map((path, index) => (path === "" ? null : <Mark key={index} path={path} width={width} />))}</>;
}

const Mark = memo(function Mark({ path, width }: Readonly<{ path: string; width: number }>) {
  return <Path d={path} stroke="black" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
});
