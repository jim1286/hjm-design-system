import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { cloneElement, useEffect, useRef, useState } from "react";
import { Animated, Pressable, View, useWindowDimensions } from "react-native";
import { glyph, overlayMotion, resolveScrim } from "@hjmds/design-contracts/foundations";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { menuRecipe } from "@hjmds/design-contracts/recipes";
import { screenPatternRecipe } from "@hjmds/design-contracts/screen-patterns";
import { useHjmNativeSafeAreaInsets, useHjmNativeTheme } from "./provider.js";
import { Text } from "./primitives.js";
import { resolveOverlayEdgeWidth, usePresentedPopup } from "./internal/overlay-motion.js";
import { OverlayGround } from "./internal/overlay-ground.js";
import { WindowModal } from "./internal/overlay-containment.js";
import { useOverlayGate } from "./internal/overlay-gate.js";
import { useHaptics } from "./internal/haptics.js";
import { GlyphAppearanceProvider, IconInkProvider } from "./internal/glyph-appearance.js";
/**
 * Canonical long-press menu without native modules (2026-10-16: conversation lists and comments need the
 * same hold menu as chat). Reply/report-style rows match the chat hold menu; danger rows are last by product order.
 * Screen-reader users open it from the host's accessibility action instead of a long press.
 */
export function ContextMenu({ children, items, onAction, accessibilityLabel, title, disabled = false, onOpenChange, open: controlledOpen, anchorY, anchorX }) {
    if (!items.length || new Set(items.map(item => item.id)).size !== items.length || items.some(item => !item.id.trim() || !item.label.trim())) {
        throw new TypeError("ContextMenu needs unique, named items");
    }
    const { colors, palette, tokens, environment } = useHjmNativeTheme();
    const insets = useHjmNativeSafeAreaInsets();
    const { width, height } = useWindowDimensions();
    const haptics = useHaptics();
    const controlled = controlledOpen !== undefined;
    const [ownAnchor, setAnchor] = useState();
    const anchor = controlled ? (controlledOpen ? anchorY ?? height / 2 : undefined) : ownAnchor;
    const queued = useRef(null);
    // Its place outlives the anchor, which the owner clears the moment it closes.
    const place = useRef(height / 2);
    const across = useRef(undefined);
    if (anchor !== undefined) {
        place.current = anchor;
        across.current = controlled ? anchorX : undefined;
    }
    const show = (y) => { if (!controlled)
        setAnchor(y); onOpenChange?.(true); };
    const close = () => { if (!controlled)
        setAnchor(undefined); onOpenChange?.(false); };
    const { shown: open, departedRef, capture } = useOverlayGate({ open: anchor !== undefined && !disabled, windowOnly: true, notifyLeave: close });
    const { presented, popup } = usePresentedPopup(overlayMotion.menu, open, environment.reducedMotion);
    /** Whether the screen has stayed in front since the menu came up: a row must not act over the next one. */
    const stillHere = useRef(() => true);
    // iOS must dismiss this modal before the product opens another sheet.
    const runQueued = () => { const id = queued.current; queued.current = null; if (id && stillHere.current())
        onAction(id); };
    // Reopened while closing: the row that was closing it must not run under the open menu.
    useEffect(() => { if (open) {
        queued.current = null;
        stillHere.current = capture();
    } }, [capture, open]);
    useEffect(() => { if (disabled)
        setAnchor(undefined); }, [disabled]);
    const rowHeight = 48;
    // An empty slot keeps the labels on one line when only some rows have a glyph.
    const hasIcons = items.some(item => Boolean(item.icon));
    const heading = title?.trim() ? title : null;
    // The title's one line, so the menu still fits on screen when it opens near the bottom.
    const titleHeight = heading ? tokens.typography[menuRecipe.title.textVariant].lineHeight + menuRecipe.title.paddingVertical * 2 : 0;
    const menuHeight = titleHeight + items.length * rowHeight + tokens.spacing.xs * 2;
    const top = Math.max((insets.top ?? 0) + tokens.spacing.sm, Math.min(place.current + tokens.spacing.xs, height - (insets.bottom ?? 0) - tokens.spacing.sm - menuHeight));
    // Beside a landscape camera the menu starts inside the safe area.
    const start = tokens.spacing.md + ((environment.direction === "rtl" ? insets.right : insets.left) ?? 0);
    const menuWidth = Math.min(width - tokens.spacing.md * 2 - (insets.left ?? 0) - (insets.right ?? 0), 280);
    const leftmost = tokens.spacing.md + (insets.left ?? 0);
    const rightmost = width - tokens.spacing.md - (insets.right ?? 0) - menuWidth;
    const hangsRight = across.current !== undefined && across.current > width / 2;
    const left = across.current === undefined ? undefined
        : Math.max(leftmost, Math.min(hangsRight ? across.current - menuWidth : across.current, rightmost));
    const edgeWidth = resolveOverlayEdgeWidth(menuRecipe.surface, environment.theme, tokens.shadow.floating.opacity > 0);
    const host = children.props;
    const trigger = cloneElement(children, {
        ...(controlled ? {} : {
            delayLongPress: host.delayLongPress ?? screenPatternRecipe.reactionHoldMs,
            onLongPress: (event) => { host.onLongPress?.(event); if (!disabled) {
                haptics("selection");
                show(event.nativeEvent.pageY);
            } },
        }),
        accessibilityActions: [...(host.accessibilityActions ?? []), { name: "contextMenu", label: accessibilityLabel }],
        onAccessibilityAction: (event) => {
            if (event.nativeEvent.actionName === "contextMenu") {
                if (!disabled)
                    show(height / 2);
                return;
            }
            host.onAccessibilityAction?.(event);
        },
    });
    return _jsxs(_Fragment, { children: [trigger, _jsx(WindowModal, { visible: presented, transparent: true, statusBarTranslucent: true, animationType: "none", onRequestClose: close, onDismiss: runQueued, children: _jsx(OverlayGround, { children: _jsxs(View, { style: { flex: 1, direction: environment.direction }, pointerEvents: open ? "auto" : "none", children: [_jsx(Animated.View, { style: { position: "absolute", inset: 0, opacity: popup.progress }, children: _jsx(Pressable, { accessible: false, importantForAccessibility: "no-hide-descendants", onPress: close, style: { position: "absolute", inset: 0, backgroundColor: resolveScrim(environment.theme) } }) }), _jsxs(Animated.View, { accessibilityViewIsModal: true, onAccessibilityEscape: close, style: { position: "absolute", top, ...(left === undefined ? { start } : { left }), width: menuWidth,
                                    opacity: popup.progress, transform: [{ scale: popup.scale }],
                                    // Out of the held row: the edge it starts from, at the height of the finger.
                                    transformOrigin: [(left === undefined ? environment.direction === "rtl" : hangsRight) ? menuWidth : 0, Math.max(0, Math.min(place.current - top, menuHeight)), 0],
                                    ...(edgeWidth ? { borderWidth: edgeWidth, borderColor: resolveColorReference(menuRecipe.surface.border, palette) } : {}), backgroundColor: colors.bg, borderRadius: tokens.radius.xl, paddingVertical: tokens.spacing.xs, overflow: "hidden" }, children: [heading ? _jsx(View, { style: { paddingHorizontal: menuRecipe.title.paddingHorizontal, paddingVertical: menuRecipe.title.paddingVertical }, children: _jsx(Text, { accessibilityRole: "header", fontRole: "ui", variant: menuRecipe.title.textVariant, tone: "muted", numberOfLines: menuRecipe.title.maxLines, children: heading }) }) : null, items.map(item => _jsxs(Pressable, { accessibilityRole: "menuitem", accessibilityLabel: item.label, accessibilityState: { disabled: item.disabled ?? false }, disabled: item.disabled ?? false, onPress: () => { if (departedRef.current)
                                            return; queued.current = item.id; close(); }, style: ({ pressed }) => ({ minHeight: rowHeight, flexDirection: "row", alignItems: "center", gap: tokens.spacing.sm, paddingHorizontal: tokens.spacing.md, opacity: item.disabled ? 0.5 : 1, backgroundColor: pressed ? colors.surface : "transparent" }), children: [hasIcons ? _jsx(View, { style: { width: glyph.md, alignItems: "center" }, children: item.icon && item.tone === "danger"
                                                    ? _jsx(GlyphAppearanceProvider, { color: colors.danger, size: glyph.md, children: _jsx(IconInkProvider, { color: colors.danger, children: item.icon }) })
                                                    : item.icon }) : null, _jsx(Text, { tone: item.tone === "danger" ? "danger" : "body", children: item.label })] }, item.id))] })] }) }) })] });
}
//# sourceMappingURL=context-menu.js.map