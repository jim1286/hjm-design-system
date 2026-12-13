import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { memo, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import { cellGridRecipe, cellGridSelectionUsesContent, isCellGridCategoryTone, resolveCellGridCategoryColors, resolveCellGridGlyphSize, resolveCellGridLayout, resolveCellGridTone, validateCellGrid, } from "@hjmds/design-contracts/components/cell-grid";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { easing, motion } from "@hjmds/design-contracts/foundations";
import { iconRecipe } from "@hjmds/design-contracts/recipes";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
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
    const [slot, setSlot] = useState(null);
    const measure = (event) => {
        const { width, height } = event.nativeEvent.layout;
        setSlot((previous) => {
            // The first measurement decides whether the height is the parent's: an empty slot only has height when the
            // parent bounds it (flex: 1). Afterwards the slot's height is the board's own, which must not feed back.
            const bounded = previous ? previous.height !== undefined : height > 0;
            const next = { width, height: bounded ? height : undefined };
            return previous && previous.width === next.width && previous.height === next.height ? previous : next;
        });
    };
    return (_jsx(View, { accessibilityLabel: props.label, onLayout: measure, style: [{ alignSelf: "stretch", alignItems: "center", justifyContent: "center" }, props.layoutStyle], children: slot && slot.width > 0 ? _jsx(Board, { ...props, variant: variant, gap: gap, aspectRatio: aspectRatio, framed: framed, slot: slot, handlers: handlers, interactive: interactive }) : null }));
}
function Board({ cells, columns, renderCell, disabled = false, variant, gap, aspectRatio, framed, slot, handlers, onCellLongPress, interactive }) {
    const { environment, palette, tokens } = useHjmNativeTheme();
    const layout = resolveCellGridLayout({ variant, columns, cellCount: cells.length, gap, framed, aspectRatio, width: slot.width,
        ...(slot.height === undefined ? {} : { height: slot.height }) });
    return (_jsx(View, { style: {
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
                borderCurve: "continuous",
            } : {}),
        }, children: cells.map((cell, index) => (_jsx(Cell, { cell: cell, index: index, width: layout.cellWidth, height: layout.cellHeight, radius: tokens.radius[layout.cellRadius], variant: variant, framed: framed, gridDisabled: disabled, interactive: interactive, longPress: onCellLongPress !== undefined, handlers: handlers, renderCell: renderCell, palette: palette, theme: environment.theme, reducedMotion: environment.reducedMotion }, cell.id))) }));
}
const sameCell = (a, b) => a === b || (a.id === b.id && a.accessibilityLabel === b.accessibilityLabel
    && a.text === b.text && a.tone === b.tone && a.selected === b.selected && a.disabled === b.disabled && a.readOnly === b.readOnly);
/** Resolved fill (null = unpainted), content ink and outline of one cell. Category tones are per-theme colours. */
function cellColors(variant, tone, framed, theme, palette) {
    if (isCellGridCategoryTone(tone))
        return { ...resolveCellGridCategoryColors(tone, theme, palette.theme), border: null };
    const roles = resolveCellGridTone(variant, tone, framed);
    return {
        background: roles.background === null ? null : resolveColorReference(roles.background, palette),
        content: resolveColorReference(roles.content, palette),
        border: roles.border === null ? null : resolveColorReference(roles.border, palette),
    };
}
/** One cell changing redraws that cell only; the product may rebuild the cell objects every render. */
const Cell = memo(function Cell({ cell, index, width, height, radius, variant, framed, gridDisabled, interactive, longPress, handlers, renderCell, palette, theme, reducedMotion }) {
    const overlay = useRef(new Animated.Value(0)).current;
    const disabled = gridDisabled || cell.disabled === true;
    const selected = cell.selected === true;
    const toneName = cell.tone ?? cellGridRecipe.defaults.tone;
    const colors = cellColors(variant, toneName, framed, theme, palette);
    const appearance = { color: colors.content, size: resolveCellGridGlyphSize(width), strokeWidth: iconRecipe.weights[cellGridRecipe.content.weight] };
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
    };
    const body = (_jsxs(_Fragment, { children: [selected ? (
            // Drawn inside the cell so selecting never changes its size or its neighbours' positions. On a filled tone the
            // brand stroke would vanish into the fill, so the cell's own ink outlines it.
            _jsx(View, { pointerEvents: "none", style: [StyleSheet.absoluteFill, { borderRadius: radius, borderWidth: cellGridRecipe.selected.width,
                        borderColor: cellGridSelectionUsesContent(toneName) ? colors.content : resolveColorReference(cellGridRecipe.selected.border, palette) }] })) : null, _jsx(View, { pointerEvents: "none", accessible: false, children: custom ?? (cell.text !== undefined ? (_jsx(Text, { color: colors.content, numberOfLines: 1, numeric: "tabular", variant: cellGridRecipe.variants[variant].textVariant, children: cell.text })) : null) })] }));
    if (!interactive || cell.readOnly === true) {
        // Not pressed: a plain view announced as text, with no pressed layer and no dimming unless it is also disabled.
        return (_jsx(View, { accessible: true, accessibilityLabel: cell.accessibilityLabel, accessibilityRole: "text", accessibilityState: { selected, disabled }, style: style, children: body }));
    }
    const release = () => {
        if (reducedMotion) {
            overlay.setValue(0);
            return;
        }
        Animated.timing(overlay, { toValue: 0, duration: motion.fast, easing: Easing.bezier(...easing.standard), useNativeDriver: true }).start();
    };
    return (_jsxs(Pressable, { accessibilityLabel: cell.accessibilityLabel, accessibilityRole: "button", accessibilityState: { selected, disabled }, disabled: disabled, onPress: () => handlers.current.press?.(cell.id, index), onLongPress: longPress ? () => handlers.current.longPress?.(cell.id, index) : undefined, 
        // The state layer appears at once (no ramp on the most frequent action) and fades on release. A finger sliding
        // off the cell releases and cancels the press: Pressable's own retention behaviour, kept as is.
        onPressIn: () => { overlay.stopAnimation(); overlay.setValue(1); }, onPressOut: release, style: style, children: [_jsx(Animated.View, { pointerEvents: "none", style: [StyleSheet.absoluteFill, { backgroundColor: resolveColorReference(cellGridRecipe.pressed.overlay, palette), opacity: overlay }] }), body] }));
}, (a, b) => sameCell(a.cell, b.cell) && a.index === b.index && a.width === b.width && a.height === b.height && a.radius === b.radius
    && a.variant === b.variant && a.framed === b.framed && a.gridDisabled === b.gridDisabled && a.interactive === b.interactive
    && a.longPress === b.longPress && a.renderCell === b.renderCell && a.palette === b.palette && a.theme === b.theme
    && a.reducedMotion === b.reducedMotion && a.handlers === b.handlers);
//# sourceMappingURL=cell-grid.js.map