import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { chipRecipe } from "@hjmds/design-contracts/recipes";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { visibleControlHeight } from "@hjmds/design-contracts/components/design-system-provider";
import { shortcutRailRecipe, validateShortcutRail, revealShortcut } from "@hjmds/design-contracts/shortcut-rail";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import X from "lucide-react-native/icons/x";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { RailChipWidthContext } from "./internal/rail-chip.js";
import { useScrollerState } from "./internal/scroller-state.js";
import { physicalScrollOffset, readingScrollOffset, scrollToX } from "./internal/reading-scroll.js";
export function ShortcutRail({ label, items, onAction, onRemove, removeLabel, removeIcon, isRemovable, leading, layout = shortcutRailRecipe.defaults.layout, size = chipRecipe.defaults.size, emphasis = shortcutRailRecipe.defaults.emphasis, renderLeading, layoutStyle, testID }) {
    validateShortcutRail(items, label, layout);
    const { palette, tokens, environment } = useHjmNativeTheme();
    const scroll = useRef(null);
    const at = useScrollerState(scroll, () => ({ viewport: 0, contentWidth: 0, offset: 0 }));
    const [itemMaxWidth, setItemMaxWidth] = useState(shortcutRailRecipe.itemMaxWidth);
    // Only a row that overflows was given its width from outside. A row as wide as its items must not cap them at the
    // width they have now, or a name that grows later stays cut.
    function fitItems() {
        const narrow = at().viewport > 0 && at().contentWidth > at().viewport;
        setItemMaxWidth(narrow ? Math.min(shortcutRailRecipe.itemMaxWidth, at().viewport) : shortcutRailRecipe.itemMaxWidth);
    }
    const frames = useRef(new Map());
    const leadingFrame = useRef(null);
    const hasLeading = leading != null && leading !== false;
    const metrics = chipRecipe.sizes[size], presentation = { ...chipRecipe.states.idle, ...shortcutRailRecipe.emphasis[emphasis] };
    const visualHeight = visibleControlHeight(metrics.height, environment.minimumVisualTarget);
    const targetHeight = Math.max(visualHeight, shortcutRailRecipe.minTouchTarget);
    const paintInset = (targetHeight - visualHeight) / 2;
    const content = resolveColorReference(presentation.content, palette);
    function revealFrame(frame) {
        const { direction } = environment;
        // A right-to-left row's place is counted back from the content's width, and iOS moves a short one off its start if asked.
        if (!frame || at().viewport <= 0 || (direction === "rtl" && at().contentWidth <= at().viewport))
            return;
        const left = physicalScrollOffset(at().offset, at().contentWidth, at().viewport, direction);
        const x = revealShortcut(left, at().viewport, frame.x, frame.width);
        if (x !== left)
            scroll.current?.scrollTo({ x: scrollToX(x, at().contentWidth, at().viewport, direction), animated: false });
    }
    function reveal(id) { revealFrame(frames.current.get(id)); }
    const removable = (item) => !!onRemove && isRemovable?.(item) !== false;
    if (!items.length && !hasLeading)
        return null;
    const controls = hasLeading ? _jsx(View, { onLayout: event => { leadingFrame.current = event.nativeEvent.layout; }, onFocus: () => { if (layout === "scroll")
            revealFrame(leadingFrame.current); }, style: { flexDirection: "row", alignItems: "center", direction: environment.direction }, children: _jsx(RailChipWidthContext.Provider, { value: layout === "scroll" ? itemMaxWidth : null, children: leading }) }) : null;
    const entries = items.map(item => _jsxs(View, { onLayout: event => { frames.current.set(item.id, event.nativeEvent.layout); }, onFocus: () => { if (layout === "scroll")
            reveal(item.id); }, style: { maxWidth: layout === "wrap" ? "100%" : itemMaxWidth, flexDirection: "row", direction: environment.direction, alignItems: "stretch",
            opacity: item.disabled ? chipRecipe.states.disabledOpacity : 1 }, children: [_jsx(View, { pointerEvents: "none", accessible: false, style: { position: "absolute", top: paintInset, bottom: paintInset, left: 0, right: 0,
                    borderWidth: chipRecipe.borderWidth, borderRadius: tokens.radius[chipRecipe.radius],
                    borderColor: resolveColorReference(presentation.border, palette), backgroundColor: resolveColorReference(presentation.background, palette) } }), _jsxs(Pressable, { accessibilityRole: "button", accessibilityLabel: item.label, accessibilityHint: item.description, accessibilityState: { disabled: !!item.disabled }, disabled: item.disabled, testID: testID ? `${testID}-${item.id}` : undefined, onPress: () => { if (!item.disabled)
                    onAction(item); }, style: ({ pressed }) => ({ flexShrink: 1, flexDirection: "row", alignItems: "center", gap: metrics.gap,
                    minWidth: shortcutRailRecipe.actionMinWidth, minHeight: targetHeight, paddingStart: metrics.paddingHorizontal,
                    paddingEnd: removable(item) ? 0 : metrics.paddingHorizontal,
                    borderRadius: tokens.radius[chipRecipe.radius], opacity: pressed ? chipRecipe.states.pressedOpacity : 1 }), children: [renderLeading ? _jsx(View, { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", children: renderLeading(item) }) : null, _jsx(Text, { fontRole: "ui", variant: metrics.textVariant, ...(layout === "scroll" ? { numberOfLines: 1 } : {}), style: { flexShrink: 1, minWidth: 0, color: content, fontWeight: chipRecipe.label.fontWeight }, children: item.label })] }), onRemove && removable(item) ? _jsx(Pressable, { accessibilityRole: "button", accessibilityLabel: removeLabel(item), accessibilityState: { disabled: !!item.disabled }, hitSlop: environment.direction === "rtl" ? { left: shortcutRailRecipe.removeHitSlop } : { right: shortcutRailRecipe.removeHitSlop }, disabled: item.disabled, testID: testID ? `${testID}-remove-${item.id}` : undefined, onPress: () => { if (!item.disabled)
                    onRemove(item); }, style: ({ pressed }) => ({ width: shortcutRailRecipe.removeWidth, minHeight: targetHeight, alignItems: "center", justifyContent: "center",
                    borderRadius: tokens.radius[chipRecipe.radius], opacity: pressed ? chipRecipe.states.pressedOpacity : 1 }), children: _jsx(View, { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", children: removeIcon ?? _jsx(LucideGlyph, { icon: X, size: shortcutRailRecipe.glyph, color: content }) }) }) : null] }, item.id));
    if (layout === "wrap")
        return _jsxs(View, { accessibilityRole: "list", accessibilityLabel: label, testID: testID, style: [{ flexDirection: "row", flexWrap: "wrap", gap: shortcutRailRecipe.gap, direction: environment.direction }, layoutStyle], children: [controls, entries] });
    return _jsxs(ScrollView, { horizontal: true, ref: scroll, accessibilityRole: "list", accessibilityLabel: label, testID: testID, showsHorizontalScrollIndicator: false, keyboardShouldPersistTaps: "handled", removeClippedSubviews: false, onLayout: event => { const { width } = event.nativeEvent.layout; if (width !== at().viewport) {
            at().viewport = width;
            fitItems();
        } }, onContentSizeChange: width => { at().contentWidth = width; if (width > at().viewport)
            fitItems(); }, onScroll: ({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
            at().offset = environment.direction === "ltr" ? contentOffset.x : readingScrollOffset(contentOffset.x, contentSize.width, layoutMeasurement.width, environment.direction);
        }, scrollEventThrottle: 16, style: [{ flexGrow: 0, direction: environment.direction }, layoutStyle], contentContainerStyle: { flexDirection: "row", gap: shortcutRailRecipe.gap,
            paddingVertical: metrics.hitSlop }, children: [controls, entries] });
}
//# sourceMappingURL=shortcut-rail.js.map