import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useId, useRef, useState } from "react";
import { ScrollView, Text as NativeText, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { dataTableFamilyRecipe, dataTableRecipe, formatLineScoreCell, resolveComparisonRow, resolveLineScore, resolveMatrix, } from "@hjmds/design-contracts/components/data-table";
import { fontWeight, spacing } from "@hjmds/design-contracts/foundations";
import { textRecipe } from "@hjmds/design-contracts/recipes";
import { resolveDatavizDivergingColors } from "@hjmds/design-contracts/dataviz";
import { useHjmNativeTheme } from "./provider.js";
import { useGroundFill } from "./internal/surface-fill.js";
import { StickyHeader } from "./internal/sticky-header.js";
import { physicalScrollOffset, readingScrollOffset, scrollToX } from "./internal/reading-scroll.js";
/*
 * Table family companions (2026-10-14): layouts products kept hand-building next to DataTable.
 * LineScore follows MLB/ESPN game headers, MatrixTable a head-to-head cross table, ComparisonTable
 * the ESPN matchup rows. Geometry and rules live in the data-table contract; these only draw.
 */
function usePalette() {
    const theme = useHjmNativeTheme();
    return { theme, colors: theme.colors, color: (reference) => resolveColorReference(reference, theme.palette) };
}
/** Innings left behind the team column: a strip that opens at its end otherwise reads as a game that began there. */
function StripStartFade({ visible, color, rtl }) {
    const id = `hjm-line-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
    if (!visible)
        return null;
    return _jsx(View, { pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { position: "absolute", top: 0, bottom: 0, start: 0, width: spacing.xl }, children: _jsxs(Svg, { width: "100%", height: "100%", children: [_jsx(Defs, { children: _jsxs(LinearGradient, { id: id, x1: rtl ? "1" : "0", y1: "0", x2: rtl ? "0" : "1", y2: "0", children: [_jsx(Stop, { offset: "0", stopColor: color, stopOpacity: 1 }), _jsx(Stop, { offset: "1", stopColor: color, stopOpacity: 0 })] }) }), _jsx(Rect, { x: "0", y: "0", width: "100%", height: "100%", fill: `url(#${id})` })] }) });
}
const num = { fontVariant: ["tabular-nums"] };
export function LineScore({ teams, totals, currentPeriod = null, minPeriods, renderTeam, accessibilityLabel, layoutStyle }) {
    const { theme, colors, color } = usePalette(), { direction } = theme.environment, ground = useGroundFill();
    const score = resolveLineScore(teams, { totals, currentPeriod, ...(minPeriods !== undefined ? { minPeriods } : {}) });
    const periods = score.columns.filter(column => column.kind === "period"), totalColumns = score.columns.filter(column => column.kind === "total");
    // Nine innings plus R/H/E/B fit a 360pt phone without scrolling; a team mark (renderTeam) replaces the
    // visible name, which stays in the row's accessibility label (2026-10-14 Yajalal device check: "L…").
    const TOTAL = 27, ROW = 36, NAME = renderTeam ? 40 : 64;
    const header = color(dataTableRecipe.header.color), live = color(dataTableFamilyRecipe.currentPeriod.color);
    // Extra innings share the strip in narrower cells, so a finished game shows all of them and its runs add up
    // (2027-01-01 Yajalal: a 12-inning game opened at the 4th). What still does not fit scrolls: it opens at the live
    // period (or the latest one; starting at inning 1 hid the 9th–11th, 2026-10-17 review N4) and fades at its start.
    const strip = useRef(null), viewport = useRef(0);
    const [stripWidth, setStripWidth] = useState(0), [startHidden, setStartHidden] = useState(false);
    const narrow = stripWidth > 0 && periods.length * 23 > stripWidth;
    const CELL = narrow ? Math.max(16, stripWidth / periods.length) : 23, DIGITS = narrow ? 13 : 14;
    const focusIndex = score.currentPeriod ?? periods.length;
    const revealPeriod = (contentWidth) => {
        const overflow = contentWidth - viewport.current;
        // Under a point is rounding of the shared width.
        if (viewport.current <= 0 || overflow <= 1) {
            setStartHidden(false);
            return;
        }
        const reading = Math.min(overflow, Math.max(0, focusIndex * CELL - viewport.current));
        setStartHidden(reading > 1);
        const left = physicalScrollOffset(reading, contentWidth, viewport.current, direction);
        strip.current?.scrollTo({ x: scrollToX(left, contentWidth, viewport.current, direction), animated: false });
        strip.current?.flashScrollIndicators();
    };
    const rowLabel = (team) => `${team.name} ${totalColumns.map(column => `${column.header} ${team.totals[column.header] ?? "—"}`).join(", ")}`;
    return _jsxs(View, { accessibilityLabel: accessibilityLabel, style: [{ direction, flexDirection: "row", borderRadius: 12, overflow: "hidden", backgroundColor: ground, paddingVertical: spacing.xs }, layoutStyle], children: [_jsxs(View, { style: { borderEndWidth: 1, borderColor: color(dataTableRecipe.row.borderBottom) }, children: [_jsx(View, { style: { height: 26 } }), teams.map(team => _jsx(View, { accessible: true, accessibilityLabel: rowLabel(team), style: { height: ROW, width: NAME, flexDirection: "row", alignItems: "center", gap: 6, paddingStart: spacing.sm }, children: renderTeam ? renderTeam(team) : _jsx(NativeText, { numberOfLines: 1, style: { flex: 1, color: score.leaderId === team.id ? colors.text : colors.textBody, fontSize: 14, fontWeight: score.leaderId === team.id ? fontWeight.semibold : textRecipe.emphasis.medium }, children: team.name }) }, team.id))] }), _jsxs(View, { style: { flex: 1 }, children: [_jsx(ScrollView, { ref: strip, horizontal: true, style: { flex: 1 }, contentContainerStyle: { flexGrow: 1 }, scrollEventThrottle: 32, onScroll: ({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => setStartHidden(readingScrollOffset(contentOffset.x, contentSize.width, layoutMeasurement.width, direction) > 1), onLayout: event => { viewport.current = event.nativeEvent.layout.width; setStripWidth(viewport.current); }, onContentSizeChange: revealPeriod, children: periods.map((column, index) => {
                            const isLive = score.currentPeriod === index + 1;
                            return _jsxs(View, { importantForAccessibility: "no-hide-descendants", accessibilityElementsHidden: true, style: { width: CELL, flexGrow: 1, alignItems: "center", borderRadius: 8, backgroundColor: isLive ? color(dataTableFamilyRecipe.currentPeriod.background) : "transparent" }, children: [_jsx(NativeText, { style: { height: 26, lineHeight: 26, color: isLive ? live : header, fontSize: 11, fontWeight: textRecipe.emphasis.medium }, children: column.header }), teams.map(team => _jsx(NativeText, { numberOfLines: 1, style: { height: ROW, lineHeight: ROW, color: team.periods[index] ? colors.text : colors.textMuted, fontSize: DIGITS, fontWeight: team.periods[index] ? textRecipe.emphasis.medium : textRecipe.emphasis.regular, ...num }, children: formatLineScoreCell(team.periods[index]) }, team.id))] }, column.id);
                        }) }), _jsx(StripStartFade, { visible: startHidden, color: ground, rtl: direction === "rtl" })] }), _jsx(View, { importantForAccessibility: "no-hide-descendants", accessibilityElementsHidden: true, style: { flexDirection: "row", borderStartWidth: 1, borderColor: color(dataTableRecipe.row.borderBottom), paddingHorizontal: 4 }, children: totalColumns.map((column, index) => _jsxs(View, { style: { width: TOTAL, alignItems: "center" }, children: [_jsx(NativeText, { style: { height: 26, lineHeight: 26, color: header, fontSize: 11, fontWeight: textRecipe.emphasis.medium }, children: column.header }), teams.map(team => _jsx(NativeText, { style: { height: ROW, lineHeight: ROW, color: index === 0 ? colors.text : colors.textBody, fontSize: index === 0 ? 16 : 14, fontWeight: index === 0 ? fontWeight.semibold : textRecipe.emphasis.medium, ...num }, children: team.totals[column.header] ?? "—" }, team.id))] }, column.id)) })] });
}
export function MatrixTable({ ids, labelOf, getCell, highlightId = null, heatColors, accessibilityLabel, cellAccessibilityLabel, layoutStyle }) {
    const { theme, colors, color } = usePalette(), ground = useGroundFill();
    const matrix = resolveMatrix(ids, getCell);
    // Product colors, else the theme's dataviz diverging pair: the recipe `info` was violet, not the documented blue (2026-11-06).
    const heat = heatColors ?? resolveDatavizDivergingColors(theme.environment.theme);
    const CELL = 58, NAME = 52, ROW = 38;
    const border = color(dataTableRecipe.row.borderBottom);
    return _jsxs(View, { accessibilityLabel: accessibilityLabel, style: [{ direction: theme.environment.direction, flexDirection: "row", borderRadius: 12, overflow: "hidden", backgroundColor: ground }, layoutStyle], children: [_jsxs(View, { style: { borderEndWidth: 1, borderColor: border }, children: [_jsx(View, { style: { height: 32 } }), ids.map(id => _jsx(View, { style: { width: NAME, height: ROW, justifyContent: "center", paddingHorizontal: spacing.sm, borderTopWidth: 1, borderColor: border, backgroundColor: id === highlightId ? color(dataTableFamilyRecipe.highlight.background) : "transparent" }, children: _jsx(NativeText, { numberOfLines: 1, style: { color: colors.text, fontSize: 13, fontWeight: id === highlightId ? fontWeight.semibold : textRecipe.emphasis.medium }, children: labelOf(id) }) }, id))] }), _jsx(ScrollView, { horizontal: true, showsHorizontalScrollIndicator: false, children: _jsxs(View, { children: [_jsx(View, { style: { flexDirection: "row", height: 32 }, children: ids.map(id => _jsx(NativeText, { accessibilityRole: "header", numberOfLines: 1, style: { width: CELL, lineHeight: 32, textAlign: "center", color: color(dataTableRecipe.header.color), fontSize: 12, fontWeight: textRecipe.emphasis.medium }, children: labelOf(id) }, id)) }), matrix.map((cells, rowIndex) => _jsx(View, { style: { flexDirection: "row", height: ROW, borderTopWidth: 1, borderColor: border }, children: cells.map((cell, columnIndex) => {
                                if (cell === "self")
                                    return _jsx(View, { accessibilityElementsHidden: true, importantForAccessibility: "no", style: { width: CELL, backgroundColor: ground } }, columnIndex);
                                const tone = cell?.tone ? dataTableFamilyRecipe.tone[cell.tone] : null;
                                return _jsxs(View, { accessible: true, accessibilityLabel: cellAccessibilityLabel ? cellAccessibilityLabel(ids[rowIndex], ids[columnIndex], cell?.label ?? "—") : `${labelOf(ids[rowIndex])}, ${labelOf(ids[columnIndex])}: ${cell?.label ?? "—"}`, style: { width: CELL, alignItems: "center", justifyContent: "center" }, children: [cell?.heat && _jsx(View, { pointerEvents: "none", style: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: heat[cell.heat.side], opacity: dataTableFamilyRecipe.heatAlpha[cell.heat.strength] } }), _jsx(NativeText, { numberOfLines: 1, style: { color: tone ? color(tone.color) : colors.textBody, fontSize: 12, fontWeight: tone ? tone.fontWeight : textRecipe.emphasis.medium, ...num }, children: cell?.label ?? "—" })] }, columnIndex);
                            }) }, ids[rowIndex]))] }) })] });
}
export function ComparisonTable({ rows, sides, showSideNames = true, accessibilityLabel, layoutStyle }) {
    const { colors, color } = usePalette(), ground = useGroundFill();
    const frame = useRef(null), NAMES = 36;
    const names = sides.map((side, index) => _jsx(NativeText, { numberOfLines: 1, style: { flexShrink: 1, color: side.color, fontSize: 13, fontWeight: textRecipe.emphasis.medium }, children: side.name }, index));
    return _jsxs(View, { ref: frame, accessibilityLabel: accessibilityLabel, style: [{ borderRadius: 12, backgroundColor: ground, paddingVertical: spacing.xs }, layoutStyle], children: [showSideNames && _jsx(View, { style: { height: NAMES - spacing.xs, flexDirection: "row", alignItems: "center", gap: spacing.sm, justifyContent: "space-between", paddingHorizontal: spacing.md }, children: names }), rows.map((row, rowIndex) => {
                const { winner, shares } = resolveComparisonRow(row), comparable = row.values[0] !== null || row.values[1] !== null;
                const shown = row.display ?? [row.values[0] === null ? "—" : String(row.values[0]), row.values[1] === null ? "—" : String(row.values[1])];
                return _jsxs(View, { accessible: true, accessibilityLabel: `${row.label} ${sides[0].name} ${shown[0]}, ${sides[1].name} ${shown[1]}`, style: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderTopWidth: rowIndex === 0 && !showSideNames ? 0 : 1, borderColor: color(dataTableRecipe.row.borderBottom), gap: spacing.xs }, children: [_jsxs(View, { style: { flexDirection: "row", alignItems: "center" }, children: [_jsx(NativeText, { style: { flex: 1, color: winner === 0 ? colors.text : colors.textSub, fontSize: 16, fontWeight: winner === 0 ? textRecipe.emphasis.medium : textRecipe.emphasis.regular, ...num }, children: shown[0] }), _jsx(NativeText, { style: { color: colors.text, fontSize: 13, fontWeight: textRecipe.emphasis.medium }, children: row.label }), _jsx(NativeText, { style: { flex: 1, textAlign: "right", color: winner === 1 ? colors.text : colors.textSub, fontSize: 16, fontWeight: winner === 1 ? textRecipe.emphasis.medium : textRecipe.emphasis.regular, ...num }, children: shown[1] })] }), comparable && _jsx(View, { style: { flexDirection: "row", gap: spacing.sm, height: 5 }, children: [0, 1].map(index => _jsx(View, { style: { flex: 1, flexDirection: index === 0 ? "row-reverse" : "row", backgroundColor: colors.surfaceAlt, borderRadius: 2 }, children: _jsx(View, { style: { width: `${shares[index] * 100}%`, borderRadius: 2, backgroundColor: sides[index].color, opacity: winner === null || winner === index ? 1 : 0.6 } }) }, index)) })] }, row.id);
            }), _jsx(StickyHeader, { frame: frame, height: NAMES, keep: 48, arrive: showSideNames ? 0 : 24, children: _jsx(View, { style: { flex: 1, paddingTop: spacing.xs, flexDirection: "row", alignItems: "center", gap: spacing.sm, justifyContent: "space-between", paddingHorizontal: spacing.md, backgroundColor: ground, borderBottomWidth: 1, borderColor: color(dataTableRecipe.row.borderBottom) }, children: names }) })] });
}
//# sourceMappingURL=table-family.js.map