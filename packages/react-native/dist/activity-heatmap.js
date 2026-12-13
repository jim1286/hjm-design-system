import { jsx as _jsx } from "react/jsx-runtime";
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Text } from './primitives.js';
import { useHjmNativeTheme } from './provider.js';
import { spacing } from '@hjmds/design-contracts/foundations';
import { resolveActivityHeatmap } from '@hjmds/design-contracts/activity-heatmap';
// Match the compact Web data-cell radius rather than the full control corner. An empty day is the brand tint, not
// the sunken gray (portfolio rule against gray fills, 2026-12-10 QA of 습관 체크); the dashed edge still marks no record.
// Cells grow to share the measured width (up to twice the base cell) so twelve weeks fill their card instead of
// sitting at its start with a wide empty strip (2026-12-09 Utilverse 습관 체크). Below the base cell the grid keeps
// that size and scrolls, as before.
const CELL_MIN = spacing.md, CELL_MAX = spacing.md * 2;
export function ActivityHeatmap({ descriptor, label, formatDay, view = 'grid' }) { const { days, columns } = resolveActivityHeatmap(descriptor); const { colors, tokens } = useHjmNativeTheme(); const [width, setWidth] = useState(0); const cell = width > 0 ? Math.min(CELL_MAX, Math.max(CELL_MIN, Math.floor((width - spacing.xxs * (columns - 1)) / columns))) : CELL_MIN; if (view === 'list')
    return _jsx(View, { accessibilityLabel: label, children: days.map(day => _jsx(Text, { children: formatDay(day.date, day.value) }, day.date)) }); return _jsx(ScrollView, { horizontal: true, accessibilityLabel: label, onLayout: (event) => setWidth(event.nativeEvent.layout.width), children: _jsx(View, { style: { flexDirection: 'row', gap: spacing.xxs }, children: Array.from({ length: columns }, (_, column) => _jsx(View, { style: { gap: spacing.xxs }, children: Array.from({ length: 7 }, (_, row) => { const day = days.find(day => day.column === column && day.row === row); return _jsx(View, { accessible: Boolean(day), accessibilityLabel: day ? formatDay(day.date, day.value) : undefined, style: { width: cell, height: cell, borderRadius: tokens.radius.sm / 4, overflow: 'hidden', backgroundColor: day ? colors.surfaceAccent : 'transparent', borderWidth: day?.value === null ? 1 : 0, borderStyle: 'dashed', borderColor: colors.border }, children: day && day.level > 0 ? _jsx(View, { pointerEvents: "none", style: { flex: 1, backgroundColor: colors.contentBrand, opacity: day.level / 4 } }) : null }, row); }) }, column)) }) }); }
//# sourceMappingURL=activity-heatmap.js.map