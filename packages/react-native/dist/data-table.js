import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { resolveDensityDefault } from "@hjmds/design-contracts/components/design-system-provider";
import { Children, isValidElement, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Animated, Pressable, ScrollView, Text as NativeText, View } from "react-native";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { dataTableColumnDefaults, dataTableDefaults, dataTableFamilyRecipe, dataTableFirstSortDirection, dataTableRecipe, getNextDataTableSortState, resolveDataTableBody, resolveDataTableHeaderBands, splitPinnedDataTableColumns, validateDataTableColumns, validateDataTableRows, validateDataTableSortState, } from "@hjmds/design-contracts/components/data-table";
import { spacing, glyph } from "@hjmds/design-contracts/foundations";
import { textRecipe } from "@hjmds/design-contracts/recipes";
import { Text } from "./primitives.js";
import { resolveDatavizDivergingColors } from "@hjmds/design-contracts/dataviz";
import { useHjmNativeTheme } from "./provider.js";
import { useGroundFill } from "./internal/surface-fill.js";
import { useContainerWidth } from "./internal/use-measure-before-paint.js";
import ArrowUp from "lucide-react-native/icons/arrow-up";
import ArrowDown from "lucide-react-native/icons/arrow-down";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { isWebRenderer } from "./internal/web-a11y.js";
import { attachScrollValue, ScreenScrollStageContext, StickyHeader } from "./internal/sticky-header.js";
import { physicalScrollOffset, readingScrollOffset, scrollToX } from "./internal/reading-scroll.js";
import { resolveActiveRowStyle, resolveCurrentLabelStyle, resolveCurrentRowStyle } from "./internal/selection-treatment.js";
import { selectionTreatmentContract } from "@hjmds/design-contracts/contracts";
/** The words of a cell drawn as one HJM `Text` of plain words, e.g. a number in a tone; null for any other element. */
function textCellWords(node) {
    if (!isValidElement(node) || node.type !== Text)
        return null;
    const parts = Children.toArray(node.props.children);
    return parts.every(part => typeof part === "string" || typeof part === "number") ? parts.join("") : null;
}
/** What a reader hears for a cell without `getCellText`: its text, "" when empty, null when only the product knows. */
function cellWords(node) {
    if (node === null || node === undefined || typeof node === "boolean")
        return "";
    return typeof node === "string" || typeof node === "number" ? String(node) : textCellWords(node);
}
const DEFAULT_WIDTH = 72, PINNED_WIDTH = 96;
const hiddenFromReader = (hidden) => hidden
    ? { "aria-hidden": true, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" } : {};
// React Native textAlign has no logical start/end; mirror through the provider direction so RTL tables read
// from the right like the Web renderer's logical alignment (2026-10-18 scenario-matrix rtl proof).
const alignOf = (align, direction) => align === "center" ? "center" : (align === "end") !== (direction === "rtl") ? "right" : "left";
export function DataTable({ columns, rows, labels, renderCell, getCellText, sortState = null, sortCycle = dataTableDefaults.sortCycle, onSortChange, onRowPress, selectedRowId: selectedRowIdProp, summaryRow, asyncState = { status: "idle" }, emptyLabel, density: suppliedDensity, footer, layoutStyle, columnGroups = [], rowGroups = [], cellStyle, heatColors, maxBodyHeight, fill = true, }) {
    validateDataTableColumns(columns);
    validateDataTableRows(rows);
    validateDataTableSortState(sortState, columns);
    const theme = useHjmNativeTheme(), { colors } = theme, ground = useGroundFill();
    const density = suppliedDensity ?? resolveDensityDefault(theme.environment.density, { comfortable: dataTableRecipe.defaults.density, compact: "compact" });
    const direction = theme.environment.direction;
    const color = (reference) => resolveColorReference(reference, theme.palette);
    // The table and its texts are read before the first paint: from onLayout alone the columns were drawn at their default
    // widths and then moved (2026-12-23).
    const rootRef = useRef(null), tableRef = useRef(null);
    const { width: tableWidth, onWidthLayout } = useContainerWidth(tableRef, undefined);
    const width = tableWidth ?? 0;
    const [atEnd, setAtEnd] = useState(false), [pressed, setPressed] = useState(null);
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
    const columnTexts = columns.map(column => {
        const values = [...rows.map(row => renderCell(row.id, column.id)), summaryRow?.(column.id)];
        // A `Text` cell is measured as it is drawn: its size and weight are the product's.
        const drawn = values.filter((value) => textCellWords(value) !== null);
        return {
            // A hidden header reserves no width; its cells alone size the column.
            header: column.headerVisibility === "hidden" ? "" : column.header,
            body: values.filter((value) => typeof value === "string" || typeof value === "number").join("\n"),
            drawn, drawnWords: drawn.map(textCellWords).join("\n"),
            textOnly: values.every(value => value === undefined || value === null || typeof value === "string" || typeof value === "number" || textCellWords(value) !== null),
        };
    });
    const textsOf = new Map(columns.map((column, index) => [column.id, columnTexts[index]]));
    const textHosts = useRef(new Map()), measuredTexts = useRef(new Map());
    const textHost = (key) => (host) => { if (host)
        textHosts.current.set(key, host);
    else
        textHosts.current.delete(key); };
    // Only texts that changed, so sorting, pressing and scrolling measure nothing. `measureLayout` leaves out the
    // transforms around the table: rows can arrive while its screen is still moving.
    useLayoutEffect(() => {
        const changed = columns.flatMap((column, index) => [[`${column.id}:header`, columnTexts[index].header], [`${column.id}:body`, columnTexts[index].body],
            ...(columnTexts[index].drawn.length > 0 ? [[`${column.id}:drawn`, columnTexts[index].drawnWords]] : [])])
            .filter(([key, text]) => measuredTexts.current.get(key) !== text);
        const root = rootRef.current;
        if (changed.length === 0 || !root)
            return;
        // In a hidden table every width is 0; onLayout brings them when it is shown.
        let shownWidth = 0;
        tableRef.current?.measureLayout?.(root, (_x, _y, measuredTable) => { shownWidth = measuredTable; });
        if (shownWidth <= 0)
            return;
        for (const [key, text] of changed)
            textHosts.current.get(key)?.measureLayout?.(root, (_x, _y, measured) => { measuredTexts.current.set(key, text); measure(key, measured); });
    });
    // A sortable header reserves the Lucide sort arrow and its gap, so sorting never changes the column width.
    const sortMarkWidth = spacing.xxs + glyph.xs;
    const textNeed = (column) => Math.ceil(Math.max((textWidths[`${column.id}:header`] ?? 0) + (column.sortable ? sortMarkWidth : 0), textWidths[`${column.id}:body`] ?? 0, textsOf.get(column.id).drawn.length > 0 ? textWidths[`${column.id}:drawn`] ?? 0 : 0)) + pad.paddingHorizontal;
    const roomyWidth = (column, pinnedColumn) => Math.max(column.width ?? (pinnedColumn ? PINNED_WIDTH : DEFAULT_WIDTH), textNeed(column));
    // The default widths are room, not a need: 96 + 72 × 4 = 384 cut the last column of a five-column score table on a
    // 370 card although every text fitted (2026-12-22 Utilverse 성적표). Columns without a declared width give that room
    // back down to their measured text when the whole table then fits; a table that still would not fit keeps it and scrolls.
    const tightWidth = (column, pinnedColumn) => {
        const measured = textWidths[`${column.id}:header`] !== undefined && textWidths[`${column.id}:body`] !== undefined
            && (textsOf.get(column.id).drawn.length === 0 || textWidths[`${column.id}:drawn`] !== undefined);
        // Any other element (an icon, a badge) has no measured text. One toned number used to keep its column at the default
        // width too, so a score table with one coloured rule cut its last columns (2026-12-23 Utilverse 볼링 점수표).
        const { textOnly } = textsOf.get(column.id);
        return column.width === undefined && measured && textOnly ? textNeed(column) : roomyWidth(column, pinnedColumn);
    };
    const total = (of) => pinned.reduce((sum, column) => sum + of(column, true), 0) + scrolling.reduce((sum, column) => sum + of(column, false), 0);
    const roomy = total(roomyWidth), tight = width > 0 && roomy > width ? total(tightWidth) : roomy;
    const kept = roomy > width && tight < roomy && tight <= width ? (width - tight) / (roomy - tight) : 1;
    // Once per column and render: a tight width reads every row, so working it out in each cell drew a 360-row table in 9 s (2026-12-23).
    const naturalWidths = new Map();
    for (const [group, pinnedColumn] of [[pinned, true], [scrolling, false]])
        for (const column of group) {
            const wide = roomyWidth(column, pinnedColumn);
            if (kept === 1) {
                naturalWidths.set(column.id, wide);
                continue;
            }
            const least = tightWidth(column, pinnedColumn);
            naturalWidths.set(column.id, least + (wide - least) * kept);
        }
    const naturalWidth = (column) => naturalWidths.get(column.id);
    const pinnedWidth = pinned.reduce((sum, column) => sum + naturalWidth(column), 0);
    // Short tables stretch scrolling columns to fill the card; wide ones keep their widths and scroll.
    const natural = scrolling.reduce((sum, column) => sum + naturalWidth(column), 0);
    const stretch = fill && width > 0 && natural > 0 && natural < width - pinnedWidth ? (width - pinnedWidth) / natural : 1;
    const widthOf = (column, pinnedColumn) => naturalWidth(column) * (pinnedColumn ? 1 : stretch);
    const overflow = width > 0 && pinnedWidth + natural > width + 1;
    // The pinned header and the pinned rows are two views, so both take this one width and the scrolling part starts at it.
    const pinnedPartWidth = pinnedWidth + (overflow ? 1 : 0);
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
    function cell(node, column, pinnedColumn, emphasis, key, decoration = null, indent = 0, current = false, hidden = false) {
        const logicalAlign = column.align ?? dataTableColumnDefaults.align, align = alignOf(logicalAlign, direction);
        const tone = decoration?.tone ? dataTableFamilyRecipe.tone[decoration.tone] : null, heat = decoration?.heat ?? null;
        // Yoga inherits the table direction: start/end alignment and indentation stay logical.
        return _jsxs(View, { ...hiddenFromReader(hidden), style: { width: widthOf(column, pinnedColumn), flexShrink: 0, height: rowHeight - 1, paddingHorizontal: pad.paddingHorizontal / 2, paddingStart: pad.paddingHorizontal / 2 + indent, // The column default applies to non-text cells too; Yoga's flex-start/end are already logical (direction-aware).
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
        const nodes = list.map(column => renderCell(rowDescriptor.id, column.id));
        // A row that opens nothing is read once by its name too, but only cells known to hold no button may be silenced: plain
        // words, or a `readAsText` column with its text. `getCellText` alone says how a cell reads, not what is in it.
        const saidByName = list.map((column, index) => cellWords(nodes[index]) !== null || (column.readAsText === true && !!getCellText?.(rowDescriptor.id, column.id)));
        const pressable = onRowPress !== undefined && !rowDescriptor.disabled, wordsOnly = saidByName.every(Boolean);
        const cells = _jsx(View, { style: { flexDirection: "row" }, children: list.map((column, index) => cell(nodes[index], column, part === "pinned", part === "pinned" || sortState?.columnId === column.id, `${rowDescriptor.id}-${column.id}`, cellStyle?.(rowDescriptor.id, column.id) ?? null, nameCell(index) ? (rowDescriptor.depth ?? 0) * dataTableFamilyRecipe.depthIndent : 0, current && nameCell(index), !pressable && !wordsOnly && saidByName[index])) });
        const style = { ...(part === "pinned" ? { width: pinnedWidth } : {}), height: rowHeight, borderTopWidth: 1, borderColor: color(dataTableRecipe.row.borderBottom), backgroundColor: rowBackground(rowDescriptor.id), opacity: rowDescriptor.disabled ? 0.5 : 1 };
        // Only the pinned half carries the accessible row so a row is announced once.
        // Rich cells may contain portraits or other components whose text cannot be
        // safely inferred. The product supplies their readable value instead of a
        // recursive React-node guess (Today Baseball player identities, 2026-10-19).
        const ownsRowAccessibility = part === "pinned" || pinned.length === 0;
        const name = ownsRowAccessibility ? columns.map(column => { const text = getCellText?.(rowDescriptor.id, column.id) ?? cellWords(renderCell(rowDescriptor.id, column.id)); return text ? `${column.header} ${text}` : column.header; }).join(", ") : undefined;
        // An accessible row swallows what is inside it, so beside a reachable cell the name is an element of its own.
        if (!pressable && !wordsOnly)
            return _jsxs(View, { style: style, children: [ownsRowAccessibility && _jsx(View, { accessible: true, accessibilityLabel: name, pointerEvents: "none", style: { position: "absolute", start: 0, end: 0, top: 0, bottom: 0 } }), cells] }, rowDescriptor.id);
        return pressable
            // accessible=false alone does not remove RN Web's role or default tab stop. The
            // pinned target already names every column; its visual scrolling half remains pointer-active only.
            ? _jsx(Pressable, { accessible: ownsRowAccessibility, accessibilityRole: ownsRowAccessibility ? "button" : undefined, "aria-hidden": !ownsRowAccessibility, accessibilityElementsHidden: !ownsRowAccessibility, importantForAccessibility: ownsRowAccessibility ? "auto" : "no-hide-descendants", tabIndex: ownsRowAccessibility ? 0 : -1, accessibilityState: { selected: selectedRowId === rowDescriptor.id }, accessibilityLabel: name, onPressIn: () => setPressed(rowDescriptor.id), onPressOut: () => setPressed(null), onPress: () => onRowPress?.(rowDescriptor.id), style: style, children: cells }, rowDescriptor.id)
            : _jsx(View, { accessible: ownsRowAccessibility, accessibilityLabel: name, ...hiddenFromReader(!ownsRowAccessibility), style: style, children: cells }, rowDescriptor.id);
    }
    // Read once as a row is, with its values: the scrolling half comes before the pinned rows in the reading order.
    const summaryWords = summaryRow ? columns.map(column => cellWords(summaryRow(column.id))) : [];
    const summaryReadable = summaryWords.every(text => text !== null);
    const summaryName = columns.flatMap((column, index) => summaryWords[index] ? [`${column.header} ${summaryWords[index]}`] : []).join(", ");
    const summary = (list, part) => {
        if (!summaryRow)
            return null;
        const owns = part === "pinned" || pinned.length === 0;
        return _jsx(View, { ...(summaryReadable && owns ? { accessible: true, accessibilityLabel: summaryName } : hiddenFromReader(summaryReadable)), style: { ...(part === "pinned" ? { width: pinnedWidth } : {}), flexDirection: "row", height: rowHeight, borderTopWidth: 1, borderColor: color(dataTableRecipe.header.borderBottom), backgroundColor: ground }, children: list.map(column => cell(summaryRow(column.id), column, part === "pinned", true, `summary-${column.id}`)) });
    };
    const headerScroll = useRef(null);
    // Distance from the reading start, which both rows share whatever their widths are at the time of an event.
    const scrolled = useRef(0), headerFrame = useRef({ viewport: 0, content: 0 });
    // A body mounted again (rows after an empty or loading table) is back at its start, and no event says so.
    // What the pinned header's columns stand by, and, left to right, attached natively so they never part from the rows.
    const stage = useContext(ScreenScrollStageContext), followsNatively = direction === "ltr" && !isWebRenderer;
    const [across] = useState(() => new Animated.Value(0)), detachAcross = useRef(null);
    const bodyScroll = useCallback((node) => {
        detachAcross.current?.();
        detachAcross.current = null;
        if (!node)
            return;
        if (scrolled.current !== 0)
            across.setValue(0);
        scrolled.current = 0;
        setAtEnd(false);
        if (stage && followsNatively)
            detachAcross.current = attachScrollValue(node, "x", across);
    }, [across, followsNatively, stage]);
    function followBody() {
        const { viewport, content } = headerFrame.current;
        if (viewport <= 0 || content <= viewport)
            return;
        headerScroll.current?.scrollTo({ x: scrollToX(physicalScrollOffset(scrolled.current, content, viewport, direction), content, viewport, direction), animated: false });
    }
    function onScroll(event) {
        const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
        scrolled.current = readingScrollOffset(contentOffset.x, contentSize.width, layoutMeasurement.width, direction);
        followBody();
        if (!followsNatively)
            across.setValue(scrolled.current);
        setAtEnd(scrolled.current + layoutMeasurement.width >= contentSize.width - 4);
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
        return _jsx(View, { accessibilityRole: showLabel ? "header" : undefined, style: { height: 30, borderTopWidth: 1, borderColor: color(dataTableRecipe.row.borderBottom), backgroundColor: ground }, children: showLabel && _jsx(View, { pointerEvents: "none", style: { position: "absolute", start: 0, top: 0, bottom: 0, ...(width > 0 ? { width } : {}), justifyContent: "center", paddingHorizontal: pad.paddingHorizontal / 2 }, children: _jsx(NativeText, { numberOfLines: 1, style: { color: color(dataTableFamilyRecipe.groupRow.color), fontSize: 12, fontWeight: textRecipe.emphasis.medium }, children: label }) }) }, `group-${id}`);
    }
    const bodyRows = (part) => body.map(item => item.kind === "group" ? groupRow(item.id, item.label, part) : row(rowById.get(item.id), part));
    // The recipe's canvas (header and group rows) is whatever the table stands on (useGroundFill).
    const headerBackground = ground;
    const status = asyncState.status;
    const bodyMessage = status === "loading" || status === "error" || rows.length === 0 ? emptyLabel : null;
    // The height is stated because a table with every column pinned has no scrolling header to give it.
    const headerRow = (list, part) => _jsxs(_Fragment, { children: [bands(list, part), _jsx(View, { style: { flexDirection: "row", height: headerHeight }, children: list.map(column => header(column, part === "pinned")) })] });
    // The header scrolls in the body's own row, so the two cannot stand at different columns. Only a bounded body needs it
    // outside, to stay while the rows scroll vertically; there it follows the body.
    const fixedHeader = maxBodyHeight !== undefined && maxBodyHeight > 0;
    const headerSpace = fixedHeader ? 0 : headerHeight + (columnGroups.length > 0 ? bandHeight : 0);
    const pinnedEdge = { width: pinnedPartWidth, borderEndWidth: overflow ? 1 : 0, borderColor: color(dataTableRecipe.row.borderBottom) };
    // The edge is a line under the rows, not a border: iOS draws a border over children, through a group name that crosses it.
    // Rows stop short of the line and a group row covers it, as on Web.
    const pinnedRows = pinned.length > 0 && _jsxs(View, { collapsable: false, style: { position: "absolute", start: 0, top: headerSpace, width: pinnedPartWidth }, children: [overflow && _jsx(View, { pointerEvents: "none", style: { position: "absolute", end: 0, top: 0, bottom: 0, width: 1, backgroundColor: color(dataTableRecipe.row.borderBottom) } }), bodyRows("pinned"), summary(pinned, "pinned")] });
    // Every header is read and focused before the first row. TalkBack orders siblings by their leading edge and then their
    // top, and VoiceOver and the browser take a whole group at a time, so the pinned rows, which carry the row buttons,
    // stand after and below a full-width part that holds the headers. That part must stay a real view (`collapsable`).
    // Under a fixed header they stand there too, so a group name is drawn over the scrolling half in both.
    const columnsBody = _jsxs(_Fragment, { children: [_jsxs(View, { collapsable: false, style: { flexDirection: "row" }, children: [!fixedHeader && _jsx(View, { pointerEvents: "none", style: { position: "absolute", start: 0, end: 0, top: 0, height: headerSpace, backgroundColor: headerBackground } }), pinned.length > 0 && (fixedHeader ? _jsx(View, { style: { width: pinnedPartWidth } }) : _jsx(View, { style: [pinnedEdge, { alignSelf: "flex-start" }], children: headerRow(pinned, "pinned") })), _jsxs(View, { style: { flex: 1 }, children: [_jsx(ScrollView, { ref: bodyScroll, horizontal: true, showsHorizontalScrollIndicator: false, onScroll: onScroll, scrollEventThrottle: 16, children: _jsxs(View, { children: [!fixedHeader && headerRow(scrolling, "scrolling"), bodyRows("scrolling"), summary(scrolling, "scrolling")] }) }), overflow && !atEnd && _jsx(View, { pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { position: "absolute", end: 0, top: headerSpace, bottom: 0, width: 24, flexDirection: "row" }, children: [0.15, 0.35, 0.55, 0.8].map(alpha => _jsx(View, { style: { flex: 1, backgroundColor: ground, opacity: alpha } }, alpha)) })] })] }), pinnedRows, !fixedHeader && _jsx(StickyHeader, { frame: tableRef, height: headerSpace, keep: rowHeight, children: _jsxs(View, { style: { flexDirection: "row", height: headerSpace, overflow: "hidden", backgroundColor: headerBackground, borderBottomWidth: 1, borderColor: color(dataTableRecipe.row.borderBottom) }, children: [pinned.length > 0 && _jsx(View, { style: pinnedEdge, children: headerRow(pinned, "pinned") }), _jsx(View, { style: { flex: 1, overflow: "hidden" }, children: _jsx(Animated.View, { style: { position: "absolute", start: 0, top: 0, transform: [{ translateX: direction === "rtl" ? across : Animated.multiply(across, -1) }] }, children: headerRow(scrolling, "scrolling") }) })] }) })] });
    return _jsxs(View, { ref: rootRef, style: [{ gap: spacing.sm, direction }, layoutStyle], children: [_jsx(ScrollView, { horizontal: true, scrollEnabled: false, pointerEvents: "none", "aria-hidden": true, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { position: "absolute", left: 0, right: 0, top: 0, height: 0, opacity: 0 }, children: _jsx(View, { style: { flexDirection: "row" }, children: columns.map((column, index) => {
                        // Each text at its own width: a header stretched to its cells had the sort mark's room added to the cells' width, and
                        // a five-column score table missed its card by 3 (2026-12-23 Utilverse 볼링 점수표).
                        return _jsxs(View, { style: { flexShrink: 0, alignItems: "flex-start" }, children: [_jsx(NativeText, { ref: textHost(`${column.id}:header`), onLayout: event => measure(`${column.id}:header`, event.nativeEvent.layout.width), style: { fontSize: 12, fontWeight: dataTableRecipe.header.fontWeight, flexShrink: 0 }, children: columnTexts[index].header }), _jsx(NativeText, { ref: textHost(`${column.id}:body`), onLayout: event => measure(`${column.id}:body`, event.nativeEvent.layout.width), style: { fontSize: 14, fontWeight: selectable && column === columns[0] ? selectionTreatmentContract.current.labelFontWeight : dataTableFamilyRecipe.tone.leader.fontWeight, fontVariant: ["tabular-nums"], flexShrink: 0 }, children: columnTexts[index].body }), columnTexts[index].drawn.length > 0 && _jsx(View, { ref: textHost(`${column.id}:drawn`), onLayout: event => measure(`${column.id}:drawn`, event.nativeEvent.layout.width), style: { flexShrink: 0 }, children: columnTexts[index].drawn.map((node, at) => _jsx(View, { style: { flexDirection: "row" }, children: node }, at)) })] }, column.id);
                    }) }) }), _jsx(View, { ref: tableRef, accessibilityLabel: labels.table, onLayout: event => onWidthLayout(event.nativeEvent.layout.width), style: { borderRadius: 12, overflow: "hidden", backgroundColor: ground }, children: bodyMessage
                    ? _jsx(View, { style: { minHeight: 120, alignItems: "center", justifyContent: "center", padding: spacing.md }, children: _jsx(Text, { tone: status === "error" ? "danger" : "muted", align: "center", children: bodyMessage }) })
                    : fixedHeader ? _jsxs(_Fragment, { children: [_jsxs(View, { style: { flexDirection: "row", backgroundColor: headerBackground }, children: [pinned.length > 0 && _jsx(View, { style: pinnedEdge, children: headerRow(pinned, "pinned") }), _jsx(ScrollView, { ref: headerScroll, horizontal: true, scrollEnabled: false, showsHorizontalScrollIndicator: false, style: { flex: 1 }, onLayout: event => { headerFrame.current.viewport = event.nativeEvent.layout.width; followBody(); }, onContentSizeChange: content => { headerFrame.current.content = content; followBody(); }, children: _jsx(View, { children: headerRow(scrolling, "scrolling") }) })] }), _jsx(ScrollView, { nestedScrollEnabled: true, style: { maxHeight: maxBodyHeight }, children: columnsBody })] }) : columnsBody }), footer] });
}
export { LineScore, MatrixTable, ComparisonTable } from "./table-family.js";
//# sourceMappingURL=data-table.js.map