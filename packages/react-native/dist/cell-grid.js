import { jsx as _jsx } from "react/jsx-runtime";
import { useRef } from "react";
import { View } from "react-native";
import { cellGridRecipe, resolveCellGridLayout, validateCellGrid, } from "@hjmds/design-contracts/components/cell-grid";
import { CellBoard, useCellBoardSlot } from "./internal/cell-board.js";
export function CellGrid(props) {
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
    const { rootRef, onLayout, slot } = useCellBoardSlot();
    const layout = slot ? resolveCellGridLayout({ variant, columns: props.columns, cellCount: props.cells.length, gap, framed, aspectRatio, width: slot.width,
        ...(slot.height === undefined ? {} : { height: slot.height }) }) : null;
    return (_jsx(View, { ref: rootRef, accessibilityLabel: props.label, onLayout: onLayout, style: [{ alignSelf: "stretch", alignItems: "center", justifyContent: "center" }, props.layoutStyle], children: layout ? (_jsx(CellBoard, { cells: props.cells, layout: layout, variant: variant, framed: framed, disabled: props.disabled ?? false, selectedEdge: props.selectedEdge ?? cellGridRecipe.defaults.selectedEdge, touch: interactive ? "press" : "none", longPress: props.onCellLongPress !== undefined, handlers: handlers, renderCell: props.renderCell })) : null }));
}
//# sourceMappingURL=cell-grid.js.map