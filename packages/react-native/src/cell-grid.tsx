import { memo, useRef, useState, type ComponentRef, type MutableRefObject, type ReactNode } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import type { AspectRatioValue } from "@hjmds/design-contracts/components/aspect-ratio";
import {
  cellGridRecipe,
  cellGridSelectionUsesContent,
  isCellGridCategoryTone,
  resolveCellGridCategoryColors,
  resolveCellGridGlyphSize,
  resolveCellGridLayout,
  resolveCellGridTone,
  validateCellGrid,
  type CellGridCategoryTone,
  type CellGridCellDescriptor,
  type CellGridContentAppearance,
  type CellGridGap,
  type CellGridTone,
  type CellGridVariant,
} from "@hjmds/design-contracts/components/cell-grid";
import type { ResolvedTheme } from "@hjmds/design-contracts/colors";
import { resolveColorReference, type ColorReferencePalette } from "@hjmds/design-contracts/color-references";
import { easing, motion } from "@hjmds/design-contracts/foundations";
import { iconRecipe } from "@hjmds/design-contracts/recipes";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { useMeasureSlotBeforePaint } from "./internal/use-measure-before-paint.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";

export type { CellGridCategoryTone, CellGridContentAppearance, CellGridGap, CellGridTone, CellGridVariant };
export type CellGridCell = CellGridCellDescriptor;

/**
 * CellGrid (beta): a fixed number of pressable cells — a board (puzzle, tic-tac-toe) or a keypad (calculator). The
 * column count is one number that does not follow the screen size, and the cells are sized from the grid's own measured
 * slot, never the window, so the grid fits a mini-app body or a sheet. Cell contents and names come from the product.
 */
export type CellGridProps = Readonly<{
  /** Accessible name of the whole grid. */
  label: string;
  variant?: CellGridVariant;
  /** Board 2–10, keypad 3–5. Fixed: the grid does not reflow by screen size. */
  columns: number;
  /** Row-major, 1–100 cells. */
  cells: readonly CellGridCell[];
  /**
   * Content centred in a cell (a mark, a glyph). Not a press target; the cell is. Replaces `cell.text`; returning null or
   * undefined keeps the default `cell.text` for that cell, so one icon key needs no copy of the text path. `appearance` is
   * the cell's content ink, glyph size and stroke — spread it onto a Lucide icon (`<Delete {...appearance} />`) so the
   * glyph matches the cell's tone instead of a fixed Icon tone.
   */
  renderCell?: (cell: CellGridCell, index: number, appearance: CellGridContentAppearance) => ReactNode;
  /**
   * Omit it (and `onCellLongPress`) for a display-only grid: every cell is announced as text and nothing is pressable.
   * A keypad must have it (TypeError).
   */
  onCellPress?: (id: string, index: number) => void;
  onCellLongPress?: (id: string, index: number) => void;
  /** Width ÷ height of a cell. Board `"square"`, keypad `"landscape"` (4:3). */
  cellAspectRatio?: AspectRatioValue;
  /** Board `"xxs"`, keypad `"xs"`. */
  gap?: CellGridGap;
  /** Sunken frame around the cells. Board `true`, keypad `false`. */
  framed?: boolean;
  disabled?: boolean;
  /** Canonical layout-only placement. Give the grid `flex: 1` to fit a bounded height (it then fits the smaller side). */
  layoutStyle?: HjmCompositionStyleProp;
}>;

type Slot = Readonly<{ width: number; height: number | undefined }>;

export function CellGrid(props: CellGridProps) {
  const variant = props.variant ?? cellGridRecipe.defaults.variant;
  const recipe = cellGridRecipe.variants[variant];
  const gap = props.gap ?? recipe.gap;
  const aspectRatio = props.cellAspectRatio ?? recipe.aspectRatio;
  const framed = props.framed ?? recipe.framed;
  const interactive = props.onCellPress !== undefined || props.onCellLongPress !== undefined;
  validateCellGrid({ label: props.label, variant, columns: props.columns, cells: props.cells, gap, aspectRatio, interactive });
  const handlers = useRef({ press: props.onCellPress, longPress: props.onCellLongPress });
  // Cells are memoised and read the latest callbacks from here, so a new inline callback does not redraw the board.
  handlers.current = { press: props.onCellPress, longPress: props.onCellLongPress };
  const [slot, setSlot] = useState<Slot | null>(null);
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const measure = ({ width, height }: Readonly<{ width: number; height: number }>) => {
    // A zero width is a hidden slot, not an answer about whether the parent bounds the height.
    if (width <= 0) return;
    setSlot((previous) => {
      // The first measurement decides whether the height is the parent's: an empty slot only has height when the
      // parent bounds it (flex: 1). Afterwards the slot's height is the board's own, which must not feed back.
      const bounded = previous ? previous.height !== undefined : height > 0;
      const next = { width, height: bounded ? height : undefined };
      return previous && previous.width === next.width && previous.height === next.height ? previous : next;
    });
  };
  // Before the first paint: from onLayout alone the board appeared a frame late and pushed what follows it down.
  const markLaidOut = useMeasureSlotBeforePaint(rootRef, true, measure);
  return (
    <View
      ref={rootRef}
      accessibilityLabel={props.label}
      onLayout={({ nativeEvent: { layout } }) => { if (layout.width > 0) markLaidOut(); measure(layout); }}
      style={[{ alignSelf: "stretch", alignItems: "center", justifyContent: "center" }, props.layoutStyle]}
    >
      {slot ? <Board {...props} variant={variant} gap={gap} aspectRatio={aspectRatio} framed={framed} slot={slot} handlers={handlers} interactive={interactive} /> : null}
    </View>
  );
}

type Handlers = MutableRefObject<Readonly<{ press: ((id: string, index: number) => void) | undefined; longPress: ((id: string, index: number) => void) | undefined }>>;

function Board({ cells, columns, renderCell, disabled = false, variant, gap, aspectRatio, framed, slot, handlers, onCellLongPress, interactive }: CellGridProps & Readonly<{
  variant: CellGridVariant; gap: CellGridGap; aspectRatio: AspectRatioValue; framed: boolean; slot: Slot; handlers: Handlers; interactive: boolean;
}>) {
  const { environment, palette, tokens } = useHjmNativeTheme();
  const layout = resolveCellGridLayout({ variant, columns, cellCount: cells.length, gap, framed, aspectRatio, width: slot.width,
    ...(slot.height === undefined ? {} : { height: slot.height }) });
  return (
    <View
      style={{
        width: layout.boardWidth,
        // A board's coordinates are the game's, not the reading direction's (RTL does not mirror a puzzle); a keypad
        // follows the reading direction like any other row of buttons.
        direction: variant === "board" ? "ltr" : environment.direction,
        flexDirection: "row",
        flexWrap: "wrap",
        rowGap: layout.gap,
        columnGap: layout.gap,
        padding: layout.framePadding,
        ...(layout.frameRadius ? {
          backgroundColor: resolveColorReference(cellGridRecipe.frame.background, palette),
          borderRadius: tokens.radius[layout.frameRadius],
          borderCurve: "continuous" as const,
        } : {}),
      }}
    >
      {cells.map((cell, index) => (
        <Cell
          key={cell.id}
          cell={cell}
          index={index}
          width={layout.cellWidth}
          height={layout.cellHeight}
          radius={tokens.radius[layout.cellRadius]}
          variant={variant}
          framed={framed}
          gridDisabled={disabled}
          interactive={interactive}
          longPress={onCellLongPress !== undefined}
          handlers={handlers}
          renderCell={renderCell}
          palette={palette}
          theme={environment.theme}
          reducedMotion={environment.reducedMotion}
        />
      ))}
    </View>
  );
}

type CellProps = Readonly<{
  cell: CellGridCell; index: number; width: number; height: number; radius: number; variant: CellGridVariant; framed: boolean;
  gridDisabled: boolean; interactive: boolean; longPress: boolean; handlers: Handlers; renderCell: CellGridProps["renderCell"];
  palette: ColorReferencePalette; theme: ResolvedTheme; reducedMotion: boolean;
}>;

const sameCell = (a: CellGridCell, b: CellGridCell) => a === b || (a.id === b.id && a.accessibilityLabel === b.accessibilityLabel
  && a.text === b.text && a.tone === b.tone && a.selected === b.selected && a.disabled === b.disabled && a.readOnly === b.readOnly);

/** Resolved fill (null = unpainted), content ink and outline of one cell. Category tones are per-theme colours. */
function cellColors(variant: CellGridVariant, tone: CellGridTone, framed: boolean, theme: ResolvedTheme, palette: ColorReferencePalette) {
  if (isCellGridCategoryTone(tone)) return { ...resolveCellGridCategoryColors(tone, theme, palette.theme), border: null };
  const roles = resolveCellGridTone(variant, tone, framed);
  return {
    background: roles.background === null ? null : resolveColorReference(roles.background, palette),
    content: resolveColorReference(roles.content, palette),
    border: roles.border === null ? null : resolveColorReference(roles.border, palette),
  };
}

/** One cell changing redraws that cell only; the product may rebuild the cell objects every render. */
const Cell = memo(function Cell({ cell, index, width, height, radius, variant, framed, gridDisabled, interactive, longPress, handlers, renderCell, palette, theme, reducedMotion }: CellProps) {
  const overlay = useRef(new Animated.Value(0)).current;
  const disabled = gridDisabled || cell.disabled === true;
  const selected = cell.selected === true;
  const toneName = cell.tone ?? cellGridRecipe.defaults.tone;
  const colors = cellColors(variant, toneName, framed, theme, palette);
  const appearance: CellGridContentAppearance = { color: colors.content, size: resolveCellGridGlyphSize(width), strokeWidth: iconRecipe.weights[cellGridRecipe.content.weight] };
  // null/undefined from renderCell means "no custom content here": the cell keeps its text (design 2 §1-3 A).
  const custom = renderCell?.(cell, index, appearance);
  const style = {
    width,
    height,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderRadius: radius,
    borderCurve: "continuous",
    ...(colors.background === null ? {} : { backgroundColor: colors.background }),
    ...(colors.border ? { borderWidth: cellGridRecipe.border.width, borderColor: colors.border } : {}),
    opacity: disabled ? cellGridRecipe.disabled.opacity : 1,
  } as const;
  const body = (
    <>
      {selected ? (
        // Drawn inside the cell so selecting never changes its size or its neighbours' positions. On a filled tone the
        // brand stroke would vanish into the fill, so the cell's own ink outlines it.
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, borderWidth: cellGridRecipe.selected.width,
          borderColor: cellGridSelectionUsesContent(toneName) ? colors.content : resolveColorReference(cellGridRecipe.selected.border, palette) }]} />
      ) : null}
      <View pointerEvents="none" accessible={false}>
        {custom ?? (cell.text !== undefined ? (
          <Text color={colors.content} numberOfLines={1} numeric="tabular" variant={cellGridRecipe.variants[variant].textVariant}>{cell.text}</Text>
        ) : null)}
      </View>
    </>
  );
  if (!interactive || cell.readOnly === true) {
    // Not pressed: a plain view announced as text, with no pressed layer and no dimming unless it is also disabled.
    return (
      <View accessible accessibilityLabel={cell.accessibilityLabel} accessibilityRole="text" accessibilityState={{ selected, disabled }} style={style}>
        {body}
      </View>
    );
  }
  const release = () => {
    if (reducedMotion) { overlay.setValue(0); return; }
    Animated.timing(overlay, { toValue: 0, duration: motion.fast, easing: Easing.bezier(...easing.standard), useNativeDriver: true }).start();
  };
  return (
    <Pressable
      accessibilityLabel={cell.accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={() => handlers.current.press?.(cell.id, index)}
      onLongPress={longPress ? () => handlers.current.longPress?.(cell.id, index) : undefined}
      // The state layer appears at once (no ramp on the most frequent action) and fades on release. A finger sliding
      // off the cell releases and cancels the press: Pressable's own retention behaviour, kept as is.
      onPressIn={() => { overlay.stopAnimation(); overlay.setValue(1); }}
      onPressOut={release}
      style={style}
    >
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: resolveColorReference(cellGridRecipe.pressed.overlay, palette), opacity: overlay }]} />
      {body}
    </Pressable>
  );
}, (a, b) => sameCell(a.cell, b.cell) && a.index === b.index && a.width === b.width && a.height === b.height && a.radius === b.radius
  && a.variant === b.variant && a.framed === b.framed && a.gridDisabled === b.gridDisabled && a.interactive === b.interactive
  && a.longPress === b.longPress && a.renderCell === b.renderCell && a.palette === b.palette && a.theme === b.theme
  && a.reducedMotion === b.reducedMotion && a.handlers === b.handlers);
