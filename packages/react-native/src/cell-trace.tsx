import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { cellGridRecipe, resolveCellGridLayout } from "@hjmds/design-contracts/components/cell-grid";
import {
  cellTraceLinePath,
  cellTraceRecipe,
  resolveCellTraceCenter,
  validateCellTrace,
  type CellTraceGeometry,
} from "@hjmds/design-contracts/components/cell-trace";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { easing, motion, spacing } from "@hjmds/design-contracts/foundations";
import type { CellGridCell, CellGridContentAppearance } from "./cell-grid.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { Button } from "./actions.js";
import { CellBoard, useCellBoardSlot } from "./internal/cell-board.js";
import { createCellTracer } from "./internal/cell-tracer.js";
import { OwnedTouch } from "./internal/owned-touch.js";
import { useScreenReader } from "./internal/use-screen-reader.js";
import { useHjmNativeTheme } from "./provider.js";

export type { CellGridCell, CellGridContentAppearance };
export type CellTraceProps = Readonly<{
  /** Accessible name of the whole board. */
  label: string;
  /** 2–10. Fixed: the board does not reflow by screen size, and a slot too narrow for 32pt cells gets smaller ones. */
  columns: number;
  /**
   * Row-major, 1–100 cells, the same cells as CellGrid. A `disabled` (dimmed) or `readOnly` (not dimmed: a wall, a
   * heading) cell takes no touch and is never in a path.
   */
  cells: readonly CellGridCell[];
  /**
   * Same as CellGrid: content centred in a cell; null or undefined keeps `cell.text`. Give a function from outside the
   * component or a `useCallback`: a new one every render redraws every cell's content while the finger moves.
   */
  renderCell?: (cell: CellGridCell, index: number, appearance: CellGridContentAppearance) => ReactNode;
  /**
   * The finger came down on a cell or entered another. `path` is every cell index since it came down, oldest first, so
   * replace the last value with it instead of adding to it. A cell is in it again when the finger came back to it. Never
   * empty here. Omit it when only the finished path matters.
   */
  onTrace?: (path: readonly number[]) => void;
  /**
   * Once for every trace: the finger lifted or the touch was taken away. A tap gives one cell. `[]` means the board got
   * other columns or another number of cells under the finger: clear what was shown and keep nothing.
   */
  onTraceEnd: (path: readonly number[]) => void;
  /**
   * Cell indexes joined by a line through their centres, under the cell contents. Default: no line. On a board that draws
   * one, pass `[]` while there is none, so the cells keep their layers.
   */
  line?: readonly number[];
  /** Name of the button that ends a trace made with a screen reader, which presses cells one by one ("Done"). */
  doneLabel: string;
  /** The whole board is dimmed and takes no touch. A trace that is under way ends. Default false. */
  disabled?: boolean;
  /** Canonical layout-only placement. Give the board `flex: 1` to fit a bounded height. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

const board = cellGridRecipe.variants.board;

/**
 * CellTrace (beta): a CellGrid board on which a finger runs over cells. It owns the touch (internal/owned-touch.tsx), so a
 * scrolling body around it stays still. It reports the cells passed; what they mean, and what is shown for them, is the
 * product's (`cellBox`, `cellLine` and `linkCells` in the contract make the usual shapes).
 */
export function CellTrace({ label, columns, cells, renderCell, onTrace, onTraceEnd, line, doneLabel, disabled = false, layoutStyle }: CellTraceProps) {
  validateCellTrace({ label, columns, cells, doneLabel });
  const { environment, palette, tokens } = useHjmNativeTheme();
  const { rootRef, onLayout, slot } = useCellBoardSlot();
  // A phone narrower than the one the board was made for gets smaller cells: other columns would change every index.
  const layout = slot ? resolveCellGridLayout({ variant: "board", columns, cellCount: cells.length, gap: board.gap, framed: board.framed,
    aspectRatio: board.aspectRatio, belowMinimum: "shrink", width: slot.width, ...(slot.height === undefined ? {} : { height: slot.height }) }) : null;
  const geometry: CellTraceGeometry | null = layout ? { columns, cellCount: cells.length, cellWidth: layout.cellWidth,
    cellHeight: layout.cellHeight, gap: layout.gap, framePadding: layout.framePadding } : null;

  // The state layer of the cell under the finger, moved without a React render.
  const headX = useRef(new Animated.Value(0)).current;
  const headY = useRef(new Animated.Value(0)).current;
  const headOpacity = useRef(new Animated.Value(0)).current;
  const [stepping, setStepping] = useState(false);
  // Touches arrive between renders and read the latest props from here.
  const latest = useRef({ geometry, cells, disabled, onTrace, onTraceEnd, reducedMotion: environment.reducedMotion });
  latest.current = { geometry, cells, disabled, onTrace, onTraceEnd, reducedMotion: environment.reducedMotion };
  const [tracer] = useState(() => createCellTracer({
    geometry: () => latest.current.geometry,
    blocked: (index) => {
      const cell = latest.current.cells[index];
      return latest.current.disabled || cell === undefined || cell.disabled === true || cell.readOnly === true;
    },
    onPath: (path) => {
      const at = latest.current.geometry;
      if (at) {
        const center = resolveCellTraceCenter(at, path[path.length - 1]!);
        headX.setValue(center.x - at.cellWidth / 2);
        headY.setValue(center.y - at.cellHeight / 2);
        headOpacity.stopAnimation();
        headOpacity.setValue(1);
      }
      latest.current.onTrace?.(path);
    },
    onDone: (path) => {
      setStepping(false);
      if (latest.current.reducedMotion) headOpacity.setValue(0);
      else Animated.timing(headOpacity, { toValue: 0, duration: motion.fast, easing: Easing.bezier(...easing.standard), useNativeDriver: true }).start();
      latest.current.onTraceEnd(path);
    },
  }));
  // The recognizer reports its own end later, or never when it is switched off; whichever comes first ends the trace.
  useEffect(() => { tracer.finish(); }, [tracer, columns, cells.length, disabled]);
  useEffect(() => () => { tracer.abandon(); }, [tracer]);
  const handlers = useRef({ step: (index: number) => { if (tracer.step(index)) setStepping(true); } });
  const screenReader = useScreenReader();

  const layered = line !== undefined;
  const linePath = geometry && line ? cellTraceLinePath(geometry, line) : "";
  const shared = { cells, variant: "board", framed: board.framed, disabled, selectedEdge: cellTraceRecipe.selectedEdge, touch: "trace", longPress: false, handlers } as const;
  return (
    <View style={[{ alignSelf: "stretch", gap: spacing[cellTraceRecipe.gap] }, layoutStyle]}>
      <View ref={rootRef} accessibilityLabel={label} onLayout={onLayout} style={{ flexGrow: 1, flexShrink: 1, alignItems: "center", justifyContent: "center" }}>
        {layout ? (
          <OwnedTouch disabled={disabled} onDown={tracer.down} onMove={tracer.move} onEnd={tracer.up}>
            <View collapsable={false} style={{ alignSelf: "center", direction: "ltr", width: layout.boardWidth, height: layout.boardHeight }}>
              <CellBoard {...shared} layout={layout} part={layered ? "plates" : "all"} renderCell={layered ? undefined : renderCell} />
              {linePath ? (
                <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width={layout.boardWidth} height={layout.boardHeight}>
                  <Path d={linePath} fill="none" stroke={resolveColorReference(cellTraceRecipe.line.color, palette)}
                    strokeOpacity={cellTraceRecipe.line.opacity[environment.theme] * (disabled ? cellGridRecipe.disabled.opacity : 1)}
                    strokeWidth={Math.min(layout.cellWidth, layout.cellHeight) * cellTraceRecipe.line.width} strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              ) : null}
              {layered ? (
                <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
                  <CellBoard {...shared} layout={layout} part="contents" renderCell={renderCell} />
                </View>
              ) : null}
              <Animated.View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: layout.cellWidth, height: layout.cellHeight,
                borderRadius: tokens.radius[layout.cellRadius], borderCurve: "continuous", backgroundColor: resolveColorReference(cellGridRecipe.pressed.overlay, palette),
                opacity: headOpacity, transform: [{ translateX: headX }, { translateY: headY }] }} />
            </View>
          </OwnedTouch>
        ) : null}
      </View>
      {screenReader || stepping ? <Button tone="secondary" disabled={disabled || !stepping} onPress={tracer.finish}>{doneLabel}</Button> : null}
    </View>
  );
}
