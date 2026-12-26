import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { cellGridRecipe, resolveCellGridLayout } from "@hjmds/design-contracts/components/cell-grid";
import { cellTraceLinePath, cellTraceRecipe, resolveCellTraceCenter, validateCellTrace, } from "@hjmds/design-contracts/components/cell-trace";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { easing, motion, spacing } from "@hjmds/design-contracts/foundations";
import { Button } from "./actions.js";
import { CellBoard, useCellBoardSlot } from "./internal/cell-board.js";
import { createCellTracer } from "./internal/cell-tracer.js";
import { OwnedTouch } from "./internal/owned-touch.js";
import { useScreenReader } from "./internal/use-screen-reader.js";
import { useHjmNativeTheme } from "./provider.js";
const board = cellGridRecipe.variants.board;
/**
 * CellTrace (beta): a CellGrid board on which a finger runs over cells. It owns the touch (internal/owned-touch.tsx), so a
 * scrolling body around it stays still. It reports the cells passed; what they mean, and what is shown for them, is the
 * product's (`cellBox`, `cellLine` and `linkCells` in the contract make the usual shapes).
 */
export function CellTrace({ label, columns, cells, renderCell, onTrace, onTraceEnd, line, doneLabel, disabled = false, layoutStyle }) {
    validateCellTrace({ label, columns, cells, doneLabel });
    const { environment, palette, tokens } = useHjmNativeTheme();
    const { rootRef, onLayout, slot } = useCellBoardSlot();
    // A phone narrower than the one the board was made for gets smaller cells: other columns would change every index.
    const layout = slot ? resolveCellGridLayout({ variant: "board", columns, cellCount: cells.length, gap: board.gap, framed: board.framed,
        aspectRatio: board.aspectRatio, belowMinimum: "shrink", width: slot.width, ...(slot.height === undefined ? {} : { height: slot.height }) }) : null;
    const geometry = layout ? { columns, cellCount: cells.length, cellWidth: layout.cellWidth,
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
                const center = resolveCellTraceCenter(at, path[path.length - 1]);
                headX.setValue(center.x - at.cellWidth / 2);
                headY.setValue(center.y - at.cellHeight / 2);
                headOpacity.stopAnimation();
                headOpacity.setValue(1);
            }
            latest.current.onTrace?.(path);
        },
        onDone: (path) => {
            setStepping(false);
            if (latest.current.reducedMotion)
                headOpacity.setValue(0);
            else
                Animated.timing(headOpacity, { toValue: 0, duration: motion.fast, easing: Easing.bezier(...easing.standard), useNativeDriver: true }).start();
            latest.current.onTraceEnd(path);
        },
    }));
    // The recognizer reports its own end later, or never when it is switched off; whichever comes first ends the trace.
    useEffect(() => { tracer.finish(); }, [tracer, columns, cells.length, disabled]);
    useEffect(() => () => { tracer.abandon(); }, [tracer]);
    const handlers = useRef({ step: (index) => { if (tracer.step(index))
            setStepping(true); } });
    const screenReader = useScreenReader();
    const layered = line !== undefined;
    const linePath = geometry && line ? cellTraceLinePath(geometry, line) : "";
    const shared = { cells, variant: "board", framed: board.framed, disabled, selectedEdge: cellTraceRecipe.selectedEdge, touch: "trace", longPress: false, handlers };
    return (_jsxs(View, { style: [{ alignSelf: "stretch", gap: spacing[cellTraceRecipe.gap] }, layoutStyle], children: [_jsx(View, { ref: rootRef, accessibilityLabel: label, onLayout: onLayout, style: { flexGrow: 1, flexShrink: 1, alignItems: "center", justifyContent: "center" }, children: layout ? (_jsx(OwnedTouch, { disabled: disabled, onDown: tracer.down, onMove: tracer.move, onEnd: tracer.up, children: _jsxs(View, { collapsable: false, style: { alignSelf: "center", direction: "ltr", width: layout.boardWidth, height: layout.boardHeight }, children: [_jsx(CellBoard, { ...shared, layout: layout, part: layered ? "plates" : "all", renderCell: layered ? undefined : renderCell }), linePath ? (_jsx(Svg, { pointerEvents: "none", style: StyleSheet.absoluteFill, width: layout.boardWidth, height: layout.boardHeight, children: _jsx(Path, { d: linePath, fill: "none", stroke: resolveColorReference(cellTraceRecipe.line.color, palette), strokeOpacity: cellTraceRecipe.line.opacity[environment.theme] * (disabled ? cellGridRecipe.disabled.opacity : 1), strokeWidth: Math.min(layout.cellWidth, layout.cellHeight) * cellTraceRecipe.line.width, strokeLinecap: "round", strokeLinejoin: "round" }) })) : null, layered ? (_jsx(View, { pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: StyleSheet.absoluteFill, children: _jsx(CellBoard, { ...shared, layout: layout, part: "contents", renderCell: renderCell }) })) : null, _jsx(Animated.View, { pointerEvents: "none", style: { position: "absolute", left: 0, top: 0, width: layout.cellWidth, height: layout.cellHeight,
                                    borderRadius: tokens.radius[layout.cellRadius], borderCurve: "continuous", backgroundColor: resolveColorReference(cellGridRecipe.pressed.overlay, palette),
                                    opacity: headOpacity, transform: [{ translateX: headX }, { translateY: headY }] } })] }) })) : null }), screenReader || stepping ? _jsx(Button, { tone: "secondary", disabled: disabled || !stepping, onPress: tracer.finish, children: doneLabel }) : null] }));
}
//# sourceMappingURL=cell-trace.js.map