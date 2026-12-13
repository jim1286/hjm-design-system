import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { resolveDensityDefault } from "@hjmds/design-contracts/components/design-system-provider";
import { useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, Text as NativeText, View } from "react-native";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { dataTableColumnDefaults, dataTableDefaults, dataTableFamilyRecipe, dataTableFirstSortDirection, dataTableRecipe, getNextDataTableSortState, resolveDataTableBody, resolveDataTableHeaderBands, splitPinnedDataTableColumns, validateDataTableColumns, validateDataTableRows, validateDataTableSortState, } from "@hjmds/design-contracts/components/data-table";
import { spacing, glyph } from "@hjmds/design-contracts/foundations";
import { textRecipe } from "@hjmds/design-contracts/recipes";
import { Text } from "./primitives.js";
import { resolveDatavizDivergingColors } from "@hjmds/design-contracts/dataviz";
import { useHjmNativeTheme } from "./provider.js";
import ArrowUp from "lucide-react-native/icons/arrow-up";
import ArrowDown from "lucide-react-native/icons/arrow-down";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { resolveActiveRowStyle, resolveCurrentLabelStyle, resolveCurrentRowStyle } from "./internal/selection-treatment.js";
import { selectionTreatmentContract } from "@hjmds/design-contracts/contracts";
const DEFAULT_WIDTH = 72, PINNED_WIDTH = 96;
// React Native textAlign has no logical start/end; mirror through the provider direction so RTL tables read
// from the right like the Web renderer's logical alignment (2026-10-18 scenario-matrix rtl proof).
const alignOf = (align, direction) => align === "center" ? "center" : (align === "end") !== (direction === "rtl") ? "right" : "left";
export function DataTable({ columns, rows, labels, renderCell, getCellText, sortState = null, sortCycle = dataTableDefaults.sortCycle, onSortChange, onRowPress, selectedRowId: selectedRowIdProp, summaryRow, asyncState = { status: "idle" }, emptyLabel, density: suppliedDensity, footer, layoutStyle, columnGroups = [], rowGroups = [], cellStyle, heatColors, maxBodyHeight, fill = true, }) {
    validateDataTableColumns(columns);
    validateDataTableRows(rows);
    validateDataTableSortState(sortState, columns);
    const theme = useHjmNativeTheme(), { colors } = theme;
    const density = suppliedDensity ?? resolveDensityDefault(theme.environment.density, { comfortable: dataTableRecipe.defaults.density, compact: "compact" });
    const direction = theme.environment.direction;
    const color = (reference) => resolveColorReference(reference, theme.palette);
    const [width, setWidth] = useState(0), [atEnd, setAtEnd] = useState(false), [pressed, setPressed] = useState(null);
    const [textWidths, setTextWidths] = useState({});
    // A row can become `current` (selectionTreatmentContract.current) only when the product states `selectedRowId`.
    const selectedRowId = selectedRowIdProp ?? null, selectable = selectedRowIdProp !== undefined;
    const { pinned, scrolling } = useMemo(() => splitPinnedDataTableColumns(columns), [columns]);
    const pad = dataTableRecipe.density[density];
    const rowHeight = density === "compact" ? 40 : 48, headerHeight = density === "compact" ? 34 : 40;
    // A declared width is a minimum: exact records and complete headers must remain readable.
    // Measure with the native font in an unconstrained horizontal rail, independent of the
    // visible column width, so truncation cannot feed a smaller width back into sizing.
    const measure = (key, measured) => setTextWidths(previous => previous[key] === measured ? previous : { ...previous, [key]: measured });
    // A sortable header reserves the Lucide sort arrow and its gap, so sorting never changes the column width.
    const sortMarkWidth = spacing.xxs + glyph.xs;
    const naturalWidth = (column, pinnedColumn) => Math.max(column.width ?? (pinnedColumn ? PINNED_WIDTH : DEFAULT_WIDTH), Math.ceil(Math.max((textWidths[`${column.id}:header`] ?? 0) + (column.sortable ? sortMarkWidth : 0), textWidths[`${column.id}:body`] ?? 0)) + pad.paddingHorizontal);
    const pinnedWidth = pinned.reduce((sum, column) => sum + naturalWidth(column, true), 0);
    // Short tables stretch scrolling columns to fill the card; wide ones keep their widths and scroll.
    const natural = scrolling.reduce((sum, column) => sum + naturalWidth(column, false), 0);
    const stretch = fill && width > 0 && natural > 0 && natural < width - pinnedWidth ? (width - pinnedWidth) / natural : 1;
    const widthOf = (column, pinnedColumn) => naturalWidth(column, pinnedColumn) * (pinnedColumn ? 1 : stretch);
    const overflow = width > 0 && pinnedWidth + natural > width + 1;
    function header(column, pinnedColumn) {
        const sortable = column.sortable ?? dataTableColumnDefaults.sortable;
        const active = sortState?.columnId === column.id ? sortState.direction : null;
        const textColor = active ? color(dataTableRecipe.sortButton.activeColor) : color(dataTableRecipe.header.color);
        const logicalAlign = column.align ?? dataTableColumnDefaults.align;
        // The sort mark is a Lucide arrow after the header text; the row follows the inherited table direction.
        const content = _jsxs(View, { style: { flexDirection: "row", alignItems: "center", gap: spacing.xxs, justifyContent: logicalAlign === "center" ? "center" : logicalAlign === "end" ? "flex-end" : "flex-start" }, children: [column.headerVisibility === "hidden" ? null : _jsx(NativeText, { numberOfLines: 1, style: { flexShrink: 1, color: textColor, fontSize: 12, fontWeight: dataTableRecipe.header.fontWeight, textAlign: alignOf(logicalAlign, direction) }, children: column.header }), active ? _jsx(LucideGlyph, { icon: active === "ascending" ? ArrowUp : ArrowDown, size: glyph.xs, color: textColor }) : null] });
        const style = { width: widthOf(column, pinnedColumn), flexShrink: 0, height: headerHeight, paddingHorizontal: pad.paddingHorizontal / 2, justifyContent: "center" };
        return sortable && onSortChange
            ? _jsx(Pressable, { accessibilityRole: "button", accessibilityLabel: labels.sortColumn(column.header, sortState?.columnId === column.id ? sortState : null), hitSlop: 4, onPress: () => onSortChange(getNextDataTableSortState(sortState, column.id, sortCycle, dataTableFirstSortDirection(column))), style: style, children: content }, column.id)
            : _jsx(View, { accessibilityRole: "header", accessibilityLabel: column.header, style: style, children: content }, column.id);
    }
    // Product colors, else the theme's dataviz diverging pair: the recipe `info` was violet, not the documented blue (2026-11-06).
    const heatBase = heatColors ?? resolveDatavizDivergingColors(theme.environment.theme);
    function cell(node, column, pinnedColumn, emphasis, key, decoration = null, indent = 0, current = false) {
        const logicalAlign = column.align ?? dataTableColumnDefaults.align, align = alignOf(logicalAlign, direction);
        const tone = decoration?.tone ? dataTableFamilyRecipe.tone[decoration.tone] : null, heat = decoration?.heat ?? null;
        // Yoga inherits the table direction: start/end alignment and indentation stay logical.
        return _jsxs(View, { style: { width: widthOf(column, pinnedColumn), flexShrink: 0, height: rowHeight - 1, paddingHorizontal: pad.paddingHorizontal / 2, paddingStart: pad.paddingHorizontal / 2 + indent, // The column default applies to non-text cells too; Yoga's flex-start/end are already logical (direction-aware).
                justifyContent: "center", alignItems: logicalAlign === "end" ? "flex-end" : logicalAlign === "center" ? "center" : "flex-start" }, children: [heat && _jsx(View, { pointerEvents: "none", style: { position: "absolute", left: 2, right: 2, top: 4, bottom: 4, borderRadius: 6, backgroundColor: heatBase[heat.side], opacity: dataTableFamilyRecipe.heatAlpha[heat.strength] } }), typeof node === "string" || typeof node === "number"
                    // The measured natural column width preserves complete values; do not ellipsize while native layout settles.
                    ? _jsx(NativeText, { style: { color: tone ? color(tone.color) : emphasis ? colors.text : color(dataTableRecipe.cell.color), fontSize: 14, fontWeight: tone ? tone.fontWeight : emphasis ? textRecipe.emphasis.medium : textRecipe.emphasis.regular, textAlign: align, fontVariant: ["tabular-nums"],
                            // The selected row's name cell carries the `current` weight step (and the selection ink unless a tone owns it).
                            ...(current ? { ...resolveCurrentLabelStyle(theme.palette, true), ...(tone ? { color: color(tone.color) } : {}) } : {}) }, children: String(node) })
                    : node] }, key);
    }
    // The selected row is the working target: the shared `current` treatment (selectionTreatmentContract.current), a square
    // full-width fill that wins over the press (`active`) fill, as on Web.
    const rowBackground = (id) => selectedRowId === id
        ? resolveCurrentRowStyle(theme.palette, true).backgroundColor
        : resolveActiveRowStyle(theme.palette, pressed === id).backgroundColor;
    function row(rowDescriptor, part) {
        const list = part === "pinned" ? pinned : scrolling;
        // The row's name cell is the first column: the one sub-rows indent and the leading pinned run keeps on screen, so
        // the weight cue never scrolls away. Native has no check column, so this weight is the selected row's only
        // non-colour cue (WCAG 1.4.1; resolved 2026-12-08 for the selection-treatment design). A product-rendered cell
        // (portrait identity) is not restyled; its row keeps the fill and the `selected` state.
        const nameCell = (index) => index === 0 && (part === "pinned" || pinned.length === 0);
        const current = selectedRowId === rowDescriptor.id;
        const cells = _jsx(View, { style: { flexDirection: "row" }, children: list.map((column, index) => cell(renderCell(rowDescriptor.id, column.id), column, part === "pinned", part === "pinned" || sortState?.columnId === column.id, `${rowDescriptor.id}-${column.id}`, cellStyle?.(rowDescriptor.id, column.id) ?? null, nameCell(index) ? (rowDescriptor.depth ?? 0) * dataTableFamilyRecipe.depthIndent : 0, current && nameCell(index))) });
        const style = { height: rowHeight, borderTopWidth: 1, borderColor: color(dataTableRecipe.row.borderBottom), backgroundColor: rowBackground(rowDescriptor.id), opacity: rowDescriptor.disabled ? 0.5 : 1 };
        // Only the pinned half carries the accessible row button so a row is announced once.
        // Rich cells may contain portraits or other components whose text cannot be
        // safely inferred. The product supplies their readable value instead of a
        // recursive React-node guess (Today Baseball player identities, 2026-10-19).
        const ownsRowAccessibility = part === "pinned" || pinned.length === 0;
        const name = ownsRowAccessibility ? columns.map(column => {
            const text = getCellText?.(rowDescriptor.id, column.id);
            if (text !== undefined)
                return `${column.header} ${text}`;
            const value = renderCell(rowDescriptor.id, column.id);
            return typeof value === "string" || typeof value === "number" ? `${column.header} ${value}` : column.header;
        }).join(", ") : undefined;
        return onRowPress && !rowDescriptor.disabled
            // accessible=false alone does not remove RN Web's role or default tab stop. The
            // pinned target already names every column; its visual scrolling half remains pointer-active only.
            ? _jsx(Pressable, { accessible: ownsRowAccessibility, accessibilityRole: ownsRowAccessibility ? "button" : undefined, "aria-hidden": !ownsRowAccessibility, accessibilityElementsHidden: !ownsRowAccessibility, importantForAccessibility: ownsRowAccessibility ? "auto" : "no-hide-descendants", tabIndex: ownsRowAccessibility ? 0 : -1, accessibilityState: { selected: selectedRowId === rowDescriptor.id }, accessibilityLabel: name, onPressIn: () => setPressed(rowDescriptor.id), onPressOut: () => setPressed(null), onPress: () => onRowPress(rowDescriptor.id), style: style, children: cells }, rowDescriptor.id)
            : _jsx(View, { accessible: part === "pinned" || pinned.length === 0, accessibilityLabel: name, style: style, children: cells }, rowDescriptor.id);
    }
    const summary = (list, part) => summaryRow ? _jsx(View, { style: { flexDirection: "row", height: rowHeight, borderTopWidth: 1, borderColor: color(dataTableRecipe.header.borderBottom), backgroundColor: color(dataTableRecipe.header.background) }, children: list.map(column => cell(summaryRow(column.id), column, part === "pinned", true, `summary-${column.id}`)) }) : null;
    const headerScroll = useRef(null);
    function onScroll(event) {
        const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
        // The header lives outside the body so it can stay fixed vertically; it follows the body horizontally.
        headerScroll.current?.scrollTo({ x: contentOffset.x, animated: false });
        setAtEnd(contentOffset.x + layoutMeasurement.width >= contentSize.width - 4);
    }
    const body = useMemo(() => resolveDataTableBody(rows, rowGroups), [rows, rowGroups]);
    const rowById = useMemo(() => new Map(rows.map(item => [item.id, item])), [rows]);
    const bandHeight = 26;
    function bands(list, part) {
        if (columnGroups.length === 0)
            return null;
        const resolved = resolveDataTableHeaderBands(list, columnGroups);
        return _jsx(View, { style: { flexDirection: "row", height: bandHeight }, children: resolved.map(band => {
                const width = band.columnIds.reduce((sum, id) => sum + widthOf(list.find(column => column.id === id), part === "pinned"), 0);
                return _jsx(View, { accessibilityRole: band.header ? "header" : undefined, style: { width, justifyContent: "flex-end", paddingHorizontal: pad.paddingHorizontal / 2, paddingBottom: 2 }, children: band.header && _jsx(View, { style: { borderBottomWidth: 1, borderColor: color(dataTableFamilyRecipe.headerBand.borderBottom), paddingBottom: 2 }, children: _jsx(NativeText, { numberOfLines: 1, style: { color: color(dataTableFamilyRecipe.headerBand.color), fontSize: 11, fontWeight: textRecipe.emphasis.medium, textAlign: "center" }, children: band.header }) }) }, band.id);
            }) });
    }
    function groupRow(id, label, part) {
        const showLabel = part === "pinned" || pinned.length === 0;
        return _jsx(View, { accessibilityRole: showLabel ? "header" : undefined, style: { height: 30, justifyContent: "center", paddingHorizontal: pad.paddingHorizontal / 2, borderTopWidth: 1, borderColor: color(dataTableRecipe.row.borderBottom), backgroundColor: color(dataTableFamilyRecipe.groupRow.background) }, children: showLabel && _jsx(NativeText, { numberOfLines: 1, style: { color: color(dataTableFamilyRecipe.groupRow.color), fontSize: 12, fontWeight: textRecipe.emphasis.medium }, children: label }) }, `group-${id}`);
    }
    const bodyRows = (part) => body.map(item => item.kind === "group" ? groupRow(item.id, item.label, part) : row(rowById.get(item.id), part));
    const headerBackground = color(dataTableRecipe.header.background);
    const status = asyncState.status;
    const bodyMessage = status === "loading" || status === "error" || rows.length === 0 ? emptyLabel : null;
    const columnsBody = _jsxs(View, { style: { flexDirection: "row" }, children: [pinned.length > 0 && _jsxs(View, { style: { borderEndWidth: overflow ? 1 : 0, borderColor: color(dataTableRecipe.row.borderBottom) }, children: [bodyRows("pinned"), summary(pinned, "pinned")] }), _jsxs(View, { style: { flex: 1 }, children: [_jsx(ScrollView, { horizontal: true, showsHorizontalScrollIndicator: false, onScroll: onScroll, scrollEventThrottle: 16, children: _jsxs(View, { children: [bodyRows("scrolling"), summary(scrolling, "scrolling")] }) }), overflow && !atEnd && _jsx(View, { pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { position: "absolute", end: 0, top: 0, bottom: 0, width: 24, flexDirection: "row" }, children: [0.15, 0.35, 0.55, 0.8].map(alpha => _jsx(View, { style: { flex: 1, backgroundColor: colors.surface, opacity: alpha } }, alpha)) })] })] });
    return _jsxs(View, { style: [{ gap: spacing.sm, direction }, layoutStyle], children: [_jsx(ScrollView, { horizontal: true, scrollEnabled: false, pointerEvents: "none", "aria-hidden": true, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { position: "absolute", left: 0, right: 0, top: 0, height: 0, opacity: 0 }, children: _jsx(View, { style: { flexDirection: "row" }, children: columns.map(column => {
                        const values = [...rows.map(row => renderCell(row.id, column.id)), summaryRow?.(column.id)]
                            .filter((value) => typeof value === "string" || typeof value === "number");
                        return _jsxs(View, { style: { flexShrink: 0 }, children: [_jsx(NativeText, { onLayout: event => measure(`${column.id}:header`, event.nativeEvent.layout.width), style: { fontSize: 12, fontWeight: dataTableRecipe.header.fontWeight, flexShrink: 0 }, children: column.headerVisibility === "hidden" ? "" : column.header }), _jsx(NativeText, { onLayout: event => measure(`${column.id}:body`, event.nativeEvent.layout.width), style: { fontSize: 14, fontWeight: selectable && column === columns[0] ? selectionTreatmentContract.current.labelFontWeight : dataTableFamilyRecipe.tone.leader.fontWeight, fontVariant: ["tabular-nums"], flexShrink: 0 }, children: values.join("\n") })] }, column.id);
                    }) }) }), _jsx(View, { accessibilityLabel: labels.table, onLayout: event => setWidth(event.nativeEvent.layout.width), style: { borderRadius: 12, overflow: "hidden", backgroundColor: colors.surface }, children: bodyMessage
                    ? _jsx(View, { style: { minHeight: 120, alignItems: "center", justifyContent: "center", padding: spacing.md }, children: _jsx(Text, { tone: status === "error" ? "danger" : "muted", align: "center", children: bodyMessage }) })
                    : _jsxs(_Fragment, { children: [_jsxs(View, { style: { flexDirection: "row", backgroundColor: headerBackground }, children: [pinned.length > 0 && _jsxs(View, { style: { borderEndWidth: overflow ? 1 : 0, borderColor: color(dataTableRecipe.row.borderBottom) }, children: [bands(pinned, "pinned"), _jsx(View, { style: { flexDirection: "row" }, children: pinned.map(column => header(column, true)) })] }), _jsx(ScrollView, { ref: headerScroll, horizontal: true, scrollEnabled: false, showsHorizontalScrollIndicator: false, style: { flex: 1 }, children: _jsxs(View, { children: [bands(scrolling, "scrolling"), _jsx(View, { style: { flexDirection: "row" }, children: scrolling.map(column => header(column, false)) })] }) })] }), maxBodyHeight ? _jsx(ScrollView, { nestedScrollEnabled: true, style: { maxHeight: maxBodyHeight }, children: columnsBody }) : columnsBody] }) }), footer] });
}
export { LineScore, MatrixTable, ComparisonTable } from "./table-family.js";
//# sourceMappingURL=data-table.js.map