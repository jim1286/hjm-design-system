import { memo, useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, PixelRatio, Platform, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import ArrowDown from "lucide-react-native/icons/arrow-down";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import ArrowUp from "lucide-react-native/icons/arrow-up";
import type { CellGridLayout } from "@hjmds/design-contracts/components/cell-grid";
import type { CellTraceGeometry } from "@hjmds/design-contracts/components/cell-trace";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import {
  centerPatternBoardRow, clampPatternBoardPlace, patternBoardPaths, patternBoardPlaceAt, patternBoardRecipe, resolvePatternBoardOverviewCell,
  resolvePatternBoardPaint, resolvePatternBoardWindow, resolvePatternBoardWindowLayout, stepPatternBoardPlace, validatePatternBoard,
  type PatternBoardColor, type PatternBoardPaint, type PatternBoardPlace, type PatternBoardSize,
} from "@hjmds/design-contracts/components/pattern-board";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { IconButton } from "./actions.js";
import { useCellBoardSlot } from "./internal/cell-board.js";
import { createCellTracer } from "./internal/cell-tracer.js";
import { warnOnce } from "./internal/diagnostics.js";
import { SlotGlyph } from "./internal/lucide-glyph.js";
import { OwnedTouch } from "./internal/owned-touch.js";
import { useScreenReader } from "./internal/use-screen-reader.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";

export type { PatternBoardColor, PatternBoardPlace };

/** A cell as `labels.cell` gets it. `color` is null for an empty one, `current` is whether it is in `currentRow`. */
export type PatternBoardCell = PatternBoardPlace & Readonly<{ color: PatternBoardColor | null; current: boolean }>;
/** The part of the pattern that is shown large. */
export type PatternBoardWindow = PatternBoardPlace & PatternBoardSize;

export type PatternBoardLabels = Readonly<{
  /** Screen-reader name of a large cell: its place, its colour in words, and that it is in the current row. */
  cell: (cell: PatternBoardCell) => string;
  /** Name of the whole picture, said again when an arrow has moved the window: "rows 1 to 8, columns 9 to 16". */
  window: (window: PatternBoardWindow) => string;
  up: string;
  down: string;
  left: string;
  right: string;
}>;

export type PatternBoardProps = Readonly<{
  /** Accessible name of the board. */
  label: string;
  /** Whole numbers from 2 to 40. */
  columns: number;
  rows: number;
  /** Row-major, exactly `columns × rows`: a color id, or null for an empty cell. Give a new array when a cell changes. */
  cells: readonly (string | null)[];
  /** Ids must be unique. A cell whose id is not here is drawn empty. */
  colors: readonly PatternBoardColor[];
  /**
   * Once a stroke, when the finger lifts or the touch is taken away: every cell it ran over, once each, as indexes into
   * `cells`, and the `paint` it began with. The board has shown the stroke by itself until then; set `cells` here at once.
   * Cells that already had the color are among them. Omit it for a board that is only read.
   */
  onPaint?: (indexes: readonly number[], color: string | null) => void;
  /** The color id a stroke leaves, or null to empty cells. Required with `onPaint`. */
  paint?: string | null;
  /**
   * The row being worked on, from 0, or null. It is marked in both pictures, and a change brings it to the middle of the
   * window. A number past the pattern (the last row is done) marks nothing.
   */
  currentRow?: number | null;
  /** Size of the window in cells, 4 to 10, default 8. A smaller pattern is shown whole, without the picture and the arrows. */
  windowColumns?: number;
  windowRows?: number;
  /** Top-left cell of the window at first. Default: the first column, and the current row in the middle. */
  initialWindow?: PatternBoardPlace;
  /** The window moved: an arrow, a finger on the picture, or `currentRow`. */
  onWindowChange?: (at: PatternBoardPlace) => void;
  labels: PatternBoardLabels;
  /** Canonical layout-only placement. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

type Draft = Readonly<{ indexes: ReadonlySet<number>; color: string | null }>;

/**
 * PatternBoard (beta): a pattern of up to 40 × 40 colored cells. Above, the whole of it as a small picture; below, one window
 * of it at the size of a finger, painted by running over it. A finger on the picture or the arrows move the window. For up to
 * 100 cells that all fit the screen, or cells that mean more than a color, use CellTrace or CellGrid.
 */
export function PatternBoard({ label, columns, rows, cells, colors, onPaint, paint, currentRow = null, windowColumns = patternBoardRecipe.window.default, windowRows = patternBoardRecipe.window.default, initialWindow, onWindowChange, labels, layoutStyle }: PatternBoardProps) {
  validatePatternBoard({ label, columns, rows, cells, colors, windowColumns, windowRows });
  if (onPaint && paint === undefined) throw new TypeError("PatternBoard needs paint (a color id, or null to empty cells) with onPaint");
  const { environment, palette } = useHjmNativeTheme();
  const { rootRef, onLayout, slot } = useCellBoardSlot();
  const screenReader = useScreenReader();
  const pattern: PatternBoardSize = { columns, rows };
  const size = resolvePatternBoardWindow(pattern, windowColumns, windowRows);
  const current = currentRow !== null && Number.isInteger(currentRow) && currentRow >= 0 && currentRow < rows ? currentRow : null;

  const [view, setView] = useState(() => ({
    column: initialWindow?.column ?? 0, row: initialWindow?.row ?? (current === null ? 0 : centerPatternBoardRow(size, current)), followed: current,
  }));
  if (view.followed !== current) setView({ column: view.column, row: current === null ? view.row : centerPatternBoardRow(size, current), followed: current });
  // A pattern that got smaller may have left the window outside it.
  const at = clampPatternBoardPlace(pattern, size, view);
  const moveTo = (place: PatternBoardPlace) => setView((now) => (now.column === place.column && now.row === place.row ? now : { ...now, ...place }));

  const layout = slot ? resolvePatternBoardWindowLayout(size, slot.width, slot.height) : null;
  const geometry: CellTraceGeometry | null = layout ? { columns: size.columns, cellCount: size.columns * size.rows, cellWidth: layout.cellWidth,
    cellHeight: layout.cellHeight, gap: layout.gap, framePadding: layout.framePadding } : null;
  const paints = useMemo(() => new Map(colors.map((color) => [color.id, resolvePatternBoardPaint(color, environment.theme, palette.theme)])), [colors, environment.theme, palette]);
  const byId = useMemo(() => new Map(colors.map((color) => [color.id, color])), [colors]);

  const [draft, setDraft] = useState<Draft | null>(null);
  // Touches arrive between renders and read the latest props from here.
  const latest = useRef({ geometry, at, columns, rows, size, paint, onPaint, onWindowChange });
  latest.current = { geometry, at, columns, rows, size, paint, onPaint, onWindowChange };
  // Where the stroke began: its path counts the cells of that window, on that pattern.
  const stroke = useRef<Readonly<{ at: PatternBoardPlace; columns: number; rows: number; color: string | null }> | null>(null);
  const [tracer] = useState(() => {
    const indexes = (path: readonly number[], from: Readonly<{ at: PatternBoardPlace; columns: number }>, width: number) =>
      new Set(path.map((cell) => (from.at.row + Math.floor(cell / width)) * from.columns + from.at.column + (cell % width)));
    return createCellTracer({
      geometry: () => latest.current.geometry,
      blocked: () => latest.current.onPaint === undefined,
      onPath: (path) => {
        const now = latest.current;
        stroke.current ??= { at: now.at, columns: now.columns, rows: now.rows, color: now.paint ?? null };
        setDraft({ indexes: indexes(path, stroke.current, now.size.columns), color: stroke.current.color });
      },
      onDone: (path) => {
        const now = latest.current, from = stroke.current;
        stroke.current = null;
        setDraft(null);
        // An empty path is a window of another shape, and on another pattern the indexes mean other cells.
        if (from === null || path.length === 0 || from.columns !== now.columns || from.rows !== now.rows) return;
        now.onPaint?.([...indexes(path, from, now.size.columns)], from.color);
      },
    });
  });
  const painting = onPaint !== undefined;
  // A window that moves under the finger (the next row, an arrow) ends the stroke where it was.
  useEffect(() => { tracer.finish(); }, [tracer, at.column, at.row, columns, rows, size.columns, size.rows, painting]);
  useEffect(() => () => { tracer.abandon(); }, [tracer]);
  const told = useRef(at);
  useEffect(() => {
    if (told.current.column === at.column && told.current.row === at.row) return;
    told.current = { column: at.column, row: at.row };
    latest.current.onWindowChange?.(told.current);
  }, [at.column, at.row]);
  // Stable, so painting one cell draws that cell only.
  const [activate] = useState(() => (index: number) => latest.current.onPaint?.([index], latest.current.paint ?? null));

  const whole = size.columns === columns && size.rows === rows;
  const arrow = (name: "up" | "down" | "left" | "right", across: -1 | 0 | 1, down: -1 | 0 | 1) => {
    const next = stepPatternBoardPlace(pattern, size, at, across, down);
    return (
      <IconButton label={labels[name]} tone="secondary" pressMotion="none" disabled={next.column === at.column && next.row === at.row}
        onPress={() => { moveTo(next); if (screenReader) AccessibilityInfo.announceForAccessibility(labels.window({ ...next, ...size })); }}>
        <SlotGlyph icon={arrows[name]} />
      </IconButton>
    );
  };
  const { gaps, row: rowLine } = patternBoardRecipe;
  const rowInWindow = current !== null && current >= at.row && current < at.row + size.rows ? current - at.row : null;
  return (
    <View style={[{ alignSelf: "stretch", gap: gaps.window }, layoutStyle]}>
      {slot && !whole ? (
        // A pattern has a left and a right of its own and does not mirror, so neither do its arrows.
        <View style={{ direction: "ltr", flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: gaps.overview }}>
          <Overview pattern={pattern} size={size} at={at} current={current} cells={cells} paints={paints} name={labels.window({ ...at, ...size })}
            cell={resolvePatternBoardOverviewCell(pattern, slot.width, PixelRatio.get())} onMove={moveTo} />
          <View style={{ alignItems: "center", gap: patternBoardRecipe.arrows.gap }}>
            {arrow("up", 0, -1)}
            <View style={{ flexDirection: "row", gap: patternBoardRecipe.arrows.size + patternBoardRecipe.arrows.gap * 2 }}>
              {arrow("left", -1, 0)}
              {arrow("right", 1, 0)}
            </View>
            {arrow("down", 0, 1)}
          </View>
        </View>
      ) : null}
      <View ref={rootRef} accessibilityLabel={label} onLayout={onLayout} style={{ flexGrow: 1, flexShrink: 1, alignItems: "center", justifyContent: "center" }}>
        {layout ? (
          <OwnedTouch disabled={!painting} onDown={tracer.down} onMove={tracer.move} onEnd={tracer.up}>
            <View collapsable={false} style={{ alignSelf: "center", direction: "ltr", flexDirection: "row", flexWrap: "wrap", width: layout.boardWidth, height: layout.boardHeight, padding: layout.framePadding, gap: layout.gap }}>
              {Array.from({ length: size.columns * size.rows }, (_, index) => {
                const column = at.column + (index % size.columns), row = at.row + Math.floor(index / size.columns);
                const patternIndex = row * columns + column;
                const drawn = draft?.indexes.has(patternIndex) ? draft.color : cells[patternIndex] ?? null;
                return <Cell key={index} index={patternIndex} side={layout.cellWidth} paint={drawn === null ? undefined : paints.get(drawn)}
                  empty={resolveColorReference(patternBoardRecipe.cell.empty, palette)} faint={resolveColorReference(patternBoardRecipe.cell.faint.border, palette)}
                  label={labels.cell({ column, row, color: drawn === null ? null : byId.get(drawn) ?? null, current: row === current })}
                  onActivate={painting ? activate : undefined} />;
              })}
              {rowInWindow === null ? null : <View pointerEvents="none" style={[rowPlace(layout, rowInWindow), { borderWidth: rowLine.width, borderColor: resolveColorReference(rowLine.border, palette) }]} />}
            </View>
          </OwnedTouch>
        ) : null}
      </View>
    </View>
  );
}

const arrows = { up: ArrowUp, down: ArrowDown, left: ArrowLeft, right: ArrowRight } as const;
const cellRadius = (side: number) => Math.min(patternBoardRecipe.cell.corner.max, side * patternBoardRecipe.cell.corner.share);

/** The line around a row, in the gaps around its cells. */
function rowPlace(layout: CellGridLayout, row: number) {
  const { outset } = patternBoardRecipe.row;
  return {
    position: "absolute", left: layout.framePadding - outset, top: layout.framePadding + row * (layout.cellHeight + layout.gap) - outset,
    width: layout.boardWidth - layout.framePadding * 2 + outset * 2, height: layout.cellHeight + outset * 2,
    borderRadius: cellRadius(layout.cellWidth) + outset, borderCurve: "continuous",
  } as const;
}

type OverviewProps = Readonly<{
  pattern: PatternBoardSize; size: PatternBoardSize; at: PatternBoardPlace; current: number | null; cells: readonly (string | null)[];
  paints: ReadonlyMap<string, PatternBoardPaint>; name: string; cell: number; onMove: (at: PatternBoardPlace) => void;
}>;

/** The whole pattern. A finger on it puts the window under itself. */
function Overview({ pattern, size, at, current, cells, paints, name, cell, onMove }: OverviewProps) {
  const { palette } = useHjmNativeTheme();
  const { inset, border, window, row } = patternBoardRecipe.overview;
  const width = pattern.columns * cell, height = pattern.rows * cell;
  const outset = window.width + window.innerWidth;
  const move = (point: Readonly<{ x: number; y: number }>) => onMove(patternBoardPlaceAt(pattern, size, cell, { x: point.x - inset, y: point.y - inset }));
  const mark = Math.max(row.size, cell);
  return (
    <View style={{ width: width + inset * 2 }}>
      <OwnedTouch disabled={false} onDown={move} onMove={move} onEnd={ignore}>
        <View collapsable={false} accessible accessibilityRole="image" accessibilityLabel={name} style={{ width: width + inset * 2, height: height + inset * 2 }}>
          <View pointerEvents="none" style={{ position: "absolute", left: inset - border.width, top: inset - border.width, width: width + border.width * 2, height: height + border.width * 2,
            borderWidth: border.width, borderColor: resolveColorReference(border.color, palette) }} />
          <Picture cells={cells} columns={pattern.columns} rows={pattern.rows} width={width} height={height} paints={paints} />
          <View pointerEvents="none" style={{ position: "absolute", left: inset + at.column * cell - outset, top: inset + at.row * cell - outset, width: size.columns * cell + outset * 2, height: size.rows * cell + outset * 2,
            borderWidth: window.width, borderColor: resolveColorReference(window.border, palette) }}>
            <View style={{ flex: 1, borderWidth: window.innerWidth, borderColor: resolveColorReference(window.inner, palette) }} />
          </View>
          {current === null ? null : rowMarks.map((side) => (
            <View key={side} pointerEvents="none" style={{ position: "absolute", ...(side === "left" ? { left: 0 } : { right: 0 }), top: inset + (current + 0.5) * cell - mark / 2, width: row.size, height: mark,
              borderRadius: row.size / 2, backgroundColor: resolveColorReference(row.color, palette) }} />
          ))}
        </View>
      </OwnedTouch>
    </View>
  );
}
const rowMarks = ["left", "right"] as const;
const ignore = () => {};

/** Drawn again when the pattern changes, not while a stroke or the window moves. */
const Picture = memo(function Picture({ cells, columns, rows, width, height, paints }: Readonly<{
  cells: readonly (string | null)[]; columns: number; rows: number; width: number; height: number; paints: ReadonlyMap<string, PatternBoardPaint>;
}>) {
  const paths = useMemo(() => [...patternBoardPaths(cells, columns)], [cells, columns]);
  const { inset } = patternBoardRecipe.overview;
  return (
    <Svg pointerEvents="none" style={{ position: "absolute", left: inset, top: inset }} width={width} height={height} viewBox={`0 0 ${columns} ${rows}`}>
      {paths.map(([id, path]) => {
        const paint = paints.get(id);
        if (!paint) warnOnce(`PatternBoard color ${id}`, `PatternBoard: cells use "${id}", which is not in colors; drawn as empty.`);
        return paint ? <Path key={id} d={path} fill={paint.fill} /> : null;
      })}
    </Svg>
  );
});

type CellProps = Readonly<{
  index: number; side: number; paint: PatternBoardPaint | undefined; empty: string; faint: string; label: string; onActivate: ((index: number) => void) | undefined;
}>;

const activateAction = [{ name: "activate" }];

/** The touch area around the cells takes the finger; a cell answers only an assistive activation, which paints it alone. */
const Cell = memo(function Cell({ index, side, paint, empty, faint, label, onActivate }: CellProps) {
  const { cell } = patternBoardRecipe;
  const border = paint === undefined ? empty : paint.faint ? faint : null;
  const press = onActivate ? () => onActivate(index) : undefined;
  return (
    <View accessible accessibilityLabel={label} accessibilityRole={press ? "button" : "text"}
      {...(press === undefined ? {} : Platform.OS === "ios" ? { onAccessibilityTap: press } : { accessibilityActions: activateAction, onAccessibilityAction: press })}
      style={[styles.cell, { width: side, height: side, borderRadius: cellRadius(side) }, paint ? { backgroundColor: paint.fill } : null, border === null ? null : { borderWidth: cell.border, borderColor: border }]}>
      {paint?.symbol ? <Text color={paint.ink} numberOfLines={1} variant={side < cell.text.compactBelow ? cell.text.compact : cell.text.regular}>{paint.symbol}</Text> : null}
    </View>
  );
});

const styles = StyleSheet.create({ cell: { alignItems: "center", justifyContent: "center", overflow: "hidden", borderCurve: "continuous" } });
