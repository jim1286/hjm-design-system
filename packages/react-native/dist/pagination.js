import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { computePaginationItems, isPaginationOpenEndedDescriptor, resolvePaginationDescriptor, resolvePaginationOpenEndedDescriptor, paginationRecipe as recipe } from '@hjmds/design-contracts/components/pagination';
import { resolveColorReference } from '@hjmds/design-contracts/color-references';
import { glyph, spacing, typography } from '@hjmds/design-contracts/foundations';
import { useRef } from 'react';
import { Pressable, View } from 'react-native';
import { ChevronGlyph } from './internal/lucide-glyph.js';
import { useContainerWidth } from './internal/use-measure-before-paint.js';
import { Text } from './primitives.js';
import { useHjmNativeTheme } from './provider.js';
/**
 * Largest sibling window whose row fits the measured width. The window is widest one page away from collapsing
 * ("1 2 3 4 5 … 16"), so on a phone only pages 4 and N-3 wrapped and dropped Next onto its own line (Diairy
 * recording, 2026-12-22). Dropping siblings keeps every control on one row at its full touch target.
 */
function fittingDescriptor(descriptor, width) {
    const { totalPages } = resolvePaginationDescriptor(descriptor, { labels: { previous: '-', next: '-' }, composeAccessibleName: () => '-' });
    const digit = typography.body.fontSize * 0.65;
    const cell = (page) => Math.max(recipe.item.minSize, String(page).length * digit + 2 * spacing.xs + 2);
    for (let siblingCount = descriptor.siblingCount ?? 1; siblingCount > 0; siblingCount -= 1) {
        const items = computePaginationItems(totalPages, descriptor.currentPage, { ...descriptor, siblingCount });
        const row = items.reduce((sum, item) => sum + recipe.gap + (item.type === 'page' ? cell(item.page) : typography.body.fontSize), 2 * recipe.item.minSize + recipe.gap);
        if (row <= width)
            return { ...descriptor, siblingCount };
    }
    return { ...descriptor, siblingCount: 0 };
}
/** Bounded Native archives need the same page window and validation as Web; feeds still use LoadMore. */
export function Pagination({ label, descriptor, labels, composeAccessibleName, composeCurrentPageLabel, onPageChange, disabled = false, testID, layoutStyle }) {
    const theme = useHjmNativeTheme();
    // Read before the first paint: from onLayout alone the widest page window was drawn first and wrapped on a phone (2026-12-23).
    const rowRef = useRef(null);
    const { width: measuredWidth, onWidthLayout } = useContainerWidth(rowRef, undefined);
    const width = measuredWidth ?? 0;
    if (!label.trim())
        throw new TypeError('Pagination label must not be empty');
    // The resolvers validate that the matching composer is a function, so a mismatched pair fails loudly.
    const openEnded = isPaginationOpenEndedDescriptor(descriptor)
        ? resolvePaginationOpenEndedDescriptor(descriptor, { labels, composeCurrentPageLabel: composeCurrentPageLabel })
        : null;
    const resolved = openEnded ?? resolvePaginationDescriptor(width > 0 ? fittingDescriptor(descriptor, width) : descriptor, { labels, composeAccessibleName: composeAccessibleName });
    const rtl = theme.environment.direction === 'rtl';
    const itemColor = (current) => resolveColorReference(recipe.item.color[current ? 'current' : 'default'], theme.palette);
    // Previous/next carry Lucide chevrons toward the reading start/end; page numbers stay text.
    const button = (key, content, accessibleName, unavailable, current, onPress) => (_jsx(Pressable, { accessibilityRole: "button", accessibilityLabel: accessibleName, accessibilityState: { disabled: disabled || unavailable, selected: current }, disabled: disabled || unavailable, onPress: () => { if (!disabled && !unavailable && !current)
            onPress(); }, style: ({ pressed }) => ({ minWidth: recipe.item.minSize, minHeight: recipe.item.minSize,
            paddingHorizontal: theme.tokens.spacing.xs, alignItems: 'center', justifyContent: 'center',
            borderRadius: theme.tokens.radius[recipe.item.radius], borderWidth: 1,
            borderColor: current ? resolveColorReference(recipe.item.border.current, theme.palette) : 'transparent',
            backgroundColor: pressed ? resolveColorReference(recipe.item.background.hover, theme.palette) : 'transparent',
            opacity: disabled || unavailable ? recipe.states.disabledOpacity : 1 }), children: content }, key));
    return _jsxs(View, { ref: rowRef, accessibilityLabel: label, testID: testID, onLayout: event => onWidthLayout(event.nativeEvent.layout.width), style: [{ flexDirection: rtl ? 'row-reverse' : 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: recipe.gap }, layoutStyle], children: [button('previous', _jsx(ChevronGlyph, { direction: "start", size: glyph.sm, color: itemColor(false) }), resolved.labels.previous, !resolved.hasPrevious, false, () => onPageChange(resolved.currentPage - 1, 'previous')), openEnded ? (
            // Plain text, not a button: it is the only page the control can address. `selected` mirrors the bounded
            // current page so assistive tech reports it the same way.
            _jsx(View, { accessible: true, accessibilityRole: "text", accessibilityLabel: openEnded.currentPageLabel, accessibilityState: { selected: true }, style: { minHeight: recipe.pageLabel.minHeight, paddingHorizontal: recipe.pageLabel.paddingHorizontal, alignItems: 'center', justifyContent: 'center' }, children: _jsx(Text, { accessible: false, style: { color: resolveColorReference(recipe.pageLabel.color, theme.palette) }, children: openEnded.currentPageLabel }) })) : null, 'items' in resolved && resolved.items.map((item, index) => item.type === 'ellipsis'
                ? _jsx(Text, { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", tone: "muted", children: "\u2026" }, `ellipsis-${index}`)
                : button(item.page, _jsx(Text, { accessible: false, style: { color: itemColor(item.current) }, children: item.page }), item.accessibleName, false, item.current, () => onPageChange(item.page, 'page'))), button('next', _jsx(ChevronGlyph, { direction: "end", size: glyph.sm, color: itemColor(false) }), resolved.labels.next, !resolved.hasNext, false, () => onPageChange(resolved.currentPage + 1, 'next'))] });
}
//# sourceMappingURL=pagination.js.map