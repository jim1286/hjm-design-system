import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { createContext, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Keyboard, Pressable, ScrollView, StyleSheet, View, findNodeHandle, useWindowDimensions } from "react-native";
import { control, glyph, resolveScrim } from "@hjmds/design-contracts/foundations";
import { chatMessageRecipe, holdMenuRecipe, screenPatternRecipe } from "@hjmds/design-contracts/screen-patterns";
import { resolveIconButtonPresentation } from "@hjmds/design-contracts/recipes";
import { useHjmNativeSafeAreaInsets, useHjmNativeTheme } from "../provider.js";
import { IconButton } from "../actions.js";
import EllipsisVertical from "lucide-react-native/icons/ellipsis-vertical";
import { OverlayGround, useDeclaredLook } from "./overlay-ground.js";
import { RaisedSurfaceContext } from "./raised-surface.js";
import { ChevronGlyph, LucideGlyph } from "./lucide-glyph.js";
import { FixedGlyph } from "./fixed-glyph.js";
import { WindowModal } from "./overlay-containment.js";
import { MessageHoldContext } from "./slot-contexts.js";
import { steadySize } from "./use-measure-before-paint.js";
import { useOverlayGate } from "./overlay-gate.js";
import { Text } from "../primitives.js";
import { ReactionPicker } from "../reaction-picker.js";
/** True inside the hold menu's preview, a second copy of the content that is only looked at. */
export const HoldMenuPreviewContext = createContext(false);
/**
 * A press on something that opens, inside content that also takes a double tap: it opens once the double-tap window has
 * passed without a second tap. Taps that go on after the second one open nothing. Without `react` it opens at once.
 */
export function useHeldTap(react) {
    const waiting = useRef(null);
    const reacted = useRef(false);
    const drop = () => { if (waiting.current)
        clearTimeout(waiting.current.timer); waiting.current = null; };
    useEffect(() => drop, []);
    const wait = (open, ms) => {
        drop();
        waiting.current = { open, timer: setTimeout(() => { waiting.current = null; open?.(); }, ms) };
    };
    return {
        /** A finger is down again: until it is known for a tap or a hold, nothing may open under it. */
        press() { if (waiting.current)
            wait(waiting.current.open, screenPatternRecipe.reactionHoldMs + chatMessageRecipe.doubleTapMs); },
        tap(open) {
            if (!react) {
                open?.();
                return;
            }
            const first = waiting.current === null;
            if (first)
                reacted.current = false;
            else if (!reacted.current) {
                reacted.current = true;
                react();
            }
            wait(first ? open : undefined, chatMessageRecipe.doubleTapMs);
        },
        /** It became a hold: the tap before it opens nothing. */
        drop,
    };
}
/** Core RN composition: no optional context-menu/Expo dependency enters the screens subpath. */
export function MessageReactions({ children, closeLabel, replyAction, menuAction, menuTitle, menuActions = [], reportAction, interactiveContent = false, align = "start", previewSurface = false, doubleTapValue, mediaHold = false, attachment, menuRef, ...picker }) {
    // Reply leads and report trails; legacy single menuAction keeps its place before report.
    const rows = [
        ...(replyAction ? [{ id: "reply", ...replyAction }] : []),
        ...menuActions,
        ...(menuAction ? [{ id: "menu", ...menuAction }] : []),
        ...(reportAction ? [{ id: "report", ...reportAction, tone: "danger" }] : []),
    ];
    const { colors, tokens, environment, palette } = useHjmNativeTheme();
    const insets = useHjmNativeSafeAreaInsets();
    const { width: windowWidth, height } = useWindowDimensions();
    /** The pressed content in the window. The horizontal frame is absent only where the host cannot measure. */
    const [anchor, setAnchor] = useState();
    // The closing fade still draws the menu, where it was.
    const lastAnchor = useRef(anchor);
    if (anchor)
        lastAnchor.current = anchor;
    const frame = anchor ?? lastAnchor.current;
    const trigger = useRef(null);
    const asDeclared = useDeclaredLook();
    const firstAction = useRef(null);
    const close = () => setAnchor(undefined);
    const { shown: open, departedRef, capture } = useOverlayGate({ open: anchor !== undefined && !picker.disabled, windowOnly: true, notifyLeave: close });
    // Once the menu is up its preview stands for the pressed content, so the original is not drawn: opening the menu puts
    // the keyboard away, the thread moves down, and the same message showed twice (2026-12-30 Utilverse DM QA).
    const [presented, setPresented] = useState(false);
    useEffect(() => { if (!open)
        setPresented(false); }, [open]);
    const lifted = open && presented ? { opacity: 0 } : null;
    /** Whether the screen has stayed in front since the menu came up: neither focus nor a row's action belongs over the next one. */
    const stillHere = useRef(() => true);
    useEffect(() => { if (open)
        stillHere.current = capture(); }, [capture, open]);
    // iOS must dismiss this modal before the product opens its action sheet.
    const queuedAction = useRef(null);
    const runQueuedAction = () => { const action = queuedAction.current; queuedAction.current = null; if (stillHere.current())
        action?.(); };
    useEffect(() => () => { queuedAction.current = null; }, []);
    useEffect(() => { if (picker.disabled)
        setAnchor(undefined); }, [picker.disabled]);
    /** The product's picker is another modal, so it waits for this one to be gone like the rows' actions do. */
    const queueMore = () => { if (departedRef.current || !picker.more || !("onPress" in picker.more))
        return; queuedAction.current = picker.more.onPress; close(); };
    const restore = () => { if (!stillHere.current())
        return; const handle = findNodeHandle(trigger.current); if (handle)
        AccessibilityInfo.setAccessibilityFocus(handle); };
    const focusPicker = () => { const handle = findNodeHandle(firstAction.current); if (handle)
        AccessibilityInfo.setAccessibilityFocus(handle); };
    // The anchor is the pressed content's top edge, so the preview stays where it was (strip above it,
    // actions below), as in the measured hold menus. A fixed −76 offset lifted action-only comment menus.
    const stripOffset = picker.options.length ? holdMenuRecipe.stripHeight + holdMenuRecipe.gap : 0;
    // Where the actions go: under the bubble while they fit there, else over it (and its strip) while that fits, so the
    // pressed bubble stays where it was, as iOS puts a context menu over a preview near the bottom. Only when neither
    // fits does the whole menu move, and then by its measured height. A guessed reserve (rows × row height + 160, +240
    // with more) lifted a DM's last bubble ~70pt over the bubble above it (2026-12-18 Utilverse QA round 19). Until the
    // first layout the menu sits at the anchor; the fade-in covers the move.
    const [menuHeight, setMenuHeight] = useState(0);
    const [contentHeight, setContentHeight] = useState(0);
    const upper = (insets.top ?? 0) + tokens.spacing.sm;
    const lower = height - (insets.bottom ?? 0) - tokens.spacing.sm;
    // The comment preview's own surface goes around the text, which stays where it was.
    const surfacePadding = previewSurface ? tokens.spacing.sm : 0;
    // A message taller than the screen shows its beginning: at full height it filled the window and its actions lay below
    // the edge with nothing to say so (2026-12-29 Utilverse DM QA). The floor keeps a glimpse of it in a very low window,
    // where the menu scrolls instead.
    const [previewHeight, setPreviewHeight] = useState(0);
    const previewRoom = Math.max(holdMenuRecipe.actionRowHeight, lower - upper - stripOffset - surfacePadding * 2 - (menuHeight > 0 ? menuHeight + holdMenuRecipe.gap : 0));
    // A window of another size (rotation, split view) laid the original out anew, so the old frame says nothing about it:
    // the menu opens from the middle, and by the message's own side.
    const heldY = frame?.windowWidth === windowWidth && frame.windowHeight === height ? frame.y : undefined;
    const at = (heldY ?? height / 2) - surfacePadding - stripOffset;
    const menuAbove = heldY !== undefined && menuHeight > 0 && contentHeight > 0 && at + contentHeight > lower && at - menuHeight - holdMenuRecipe.gap >= upper;
    const top = Math.max(upper, Math.min(menuAbove ? at - menuHeight - holdMenuRecipe.gap : at, lower - contentHeight));
    // Sideways too the preview covers the pressed content: laid out from the menu's own edge it sat over the avatar column,
    // with the original showing beside it (2026-12-23 Utilverse DM). Measured in window coordinates, placed from the reading
    // start, so avatars, own messages, tails and RTL need no cases of their own.
    const heldWidth = frame?.windowWidth === windowWidth ? frame.width : undefined;
    const heldStart = frame?.x === undefined || heldWidth === undefined ? undefined
        : (environment.direction === "rtl" ? windowWidth - frame.x - heldWidth : frame.x);
    // Beside a landscape camera the menu's own edge is the safe area's.
    const rtl = environment.direction === "rtl";
    const startInset = holdMenuRecipe.inset + ((rtl ? insets.right : insets.left) ?? 0), endInset = holdMenuRecipe.inset + ((rtl ? insets.left : insets.right) ?? 0);
    const ownSide = { alignSelf: align === "end" ? "flex-end" : "flex-start", marginStart: startInset, marginEnd: endInset };
    // The original's width, not its content's: a bubble that shares its row with a time wraps earlier. One device pixel
    // more is allowed because the measured frame is rounded to pixels and a hair less room would wrap the last word.
    const previewPlace = heldStart === undefined || heldWidth === undefined
        ? { ...ownSide, maxWidth: screenPatternRecipe.messageMaxWidth }
        : { alignSelf: "flex-start", marginStart: Math.max(0, heldStart - surfacePadding), minWidth: heldWidth + surfacePadding * 2, maxWidth: heldWidth + surfacePadding * 2 + StyleSheet.hairlineWidth };
    const menuPlace = heldStart === undefined || heldWidth === undefined
        ? ownSide
        : { alignSelf: "flex-start", marginStart: Math.max(startInset, Math.min(windowWidth - endInset - holdMenuRecipe.actionWidth, align === "end" ? heldStart + heldWidth + surfacePadding - holdMenuRecipe.actionWidth : heldStart - surfacePadding)) };
    // Opening the menu puts the keyboard away and the thread follows it down, so a frame measured before that held the
    // preview hundreds of points above the message's own place (2026-12-31 Yajalal chat). The keyboard goes first.
    const awaitingKeyboard = useRef(null);
    useEffect(() => () => awaitingKeyboard.current?.remove(), []);
    const openAt = (fallbackY) => {
        const measure = () => {
            const node = trigger.current;
            if (node && typeof node.measureInWindow === "function")
                node.measureInWindow((x, y, width) => setAnchor({ x, y, width, windowWidth, windowHeight: height }));
            else
                setAnchor({ y: fallbackY, windowWidth, windowHeight: height });
        };
        awaitingKeyboard.current?.remove();
        awaitingKeyboard.current = null;
        if (!Keyboard.isVisible()) {
            measure();
            return;
        }
        awaitingKeyboard.current = Keyboard.addListener("keyboardDidHide", () => {
            awaitingKeyboard.current?.remove();
            awaitingKeyboard.current = null;
            // One frame later the thread has taken its new height.
            requestAnimationFrame(measure);
        });
        Keyboard.dismiss();
    };
    // Opened from the summary, the menu still anchors on the pressed bubble so the preview stays in place.
    useImperativeHandle(menuRef, () => ({ open: () => { if (!picker.disabled)
            openAt(height / 2); } }), [picker.disabled, height, windowWidth]);
    // One object for the life of the message, so opening or measuring the menu does not draw its card again.
    const openLatest = useRef(openAt);
    useEffect(() => { openLatest.current = openAt; });
    const hold = useMemo(() => picker.disabled ? null : { open: (pageY) => openLatest.current(pageY) }, [picker.disabled]);
    const lastTap = useRef(0);
    const onTap = (time) => {
        const second = time - lastTap.current <= chatMessageRecipe.doubleTapMs;
        lastTap.current = second ? 0 : time;
        if (second && picker.value !== doubleTapValue)
            picker.onValueChange(doubleTapValue);
    };
    const menu = menuTitle || rows.length ? _jsxs(View, { onLayout: event => { const next = event.nativeEvent.layout.height; setMenuHeight(held => steadySize(held, next)); }, style: { ...menuPlace, width: holdMenuRecipe.actionWidth, backgroundColor: colors.bg, borderRadius: holdMenuRecipe.actionRadius, paddingVertical: tokens.spacing.xs, overflow: "hidden" }, children: [menuTitle ? _jsx(View, { style: { paddingHorizontal: tokens.spacing.md, paddingVertical: tokens.spacing.xs }, children: _jsx(Text, { variant: "caption", tone: "muted", children: menuTitle }) }) : null, rows.map(row => _jsxs(Pressable, { accessibilityRole: "button", accessibilityLabel: row.label, accessibilityState: { disabled: row.disabled ?? false }, disabled: row.disabled ?? false, onPress: () => { if (departedRef.current)
                    return; queuedAction.current = row.onPress; close(); }, style: ({ pressed }) => ({ minHeight: holdMenuRecipe.actionRowHeight, flexDirection: "row", alignItems: "center", gap: tokens.spacing.sm, paddingHorizontal: tokens.spacing.md, opacity: row.disabled ? 0.5 : 1, backgroundColor: pressed ? colors.surface : "transparent" }), children: [row.icon ? _jsx(View, { style: { width: holdMenuRecipe.iconSize, alignItems: "center" }, children: row.icon }) : null, _jsx(View, { style: { flex: 1, minWidth: 0 }, children: _jsx(Text, { tone: row.tone === "danger" ? "danger" : "body", children: row.label }) }), row.submenu ? _jsx(ChevronGlyph, { direction: "end", size: glyph.sm, color: colors.textMuted }) : null] }, row.id))] }) : null;
    const target = _jsx(_Fragment, { children: _jsx(Pressable, { ref: trigger, style: attachment === undefined && lifted ? { flexShrink: 1, ...lifted } : { flexShrink: 1 }, accessible: !interactiveContent, disabled: picker.disabled ?? false, accessibilityRole: "button", accessibilityHint: picker.label, accessibilityState: { disabled: picker.disabled ?? false }, delayLongPress: screenPatternRecipe.reactionHoldMs, onLongPress: event => openAt(event.nativeEvent.pageY), ...(doubleTapValue === undefined ? {} : { onPress: (event) => onTap(event.nativeEvent.timestamp) }), accessibilityActions: [{ name: "activate", label: picker.label }, ...(replyAction && !replyAction.disabled ? [{ name: "reply", label: replyAction.label }] : [])], onAccessibilityAction: event => { if (event.nativeEvent.actionName === "reply") {
                if (replyAction && !replyAction.disabled)
                    replyAction.onPress();
            }
            else if (!picker.disabled)
                openAt(height / 2); }, children: _jsx(MessageHoldContext.Provider, { value: hold, children: children }) }) });
    return _jsxs(_Fragment, { children: [attachment === undefined ? target : _jsxs(View, { style: { flexShrink: 1, alignItems: align === "end" ? "flex-end" : "flex-start", ...lifted }, children: [target, attachment] }), interactiveContent && !mediaHold ? _jsx(IconButton, { label: picker.label, tone: "ghost", size: "small", disabled: picker.disabled ?? false, onPress: () => openAt(height / 2), accessibilityActions: replyAction && !replyAction.disabled ? [{ name: "reply", label: replyAction.label }] : [], onAccessibilityAction: event => { if (event.nativeEvent.actionName === "reply" && replyAction && !replyAction.disabled)
                    replyAction.onPress(); }, children: _jsx(LucideGlyph, { icon: EllipsisVertical, size: glyph.sm, color: resolveIconButtonPresentation("ghost", palette).content }) }) : null, _jsx(WindowModal, { visible: open, transparent: true, statusBarTranslucent: true, animationType: environment.reducedMotion ? "none" : "fade", onRequestClose: close, onDismiss: () => { restore(); runQueuedAction(); }, onShow: () => { if (open) {
                    setPresented(true);
                    focusPicker();
                } }, children: _jsx(OverlayGround, { children: _jsxs(View, { style: { flex: 1 }, children: [_jsx(Pressable, { accessible: false, importantForAccessibility: "no-hide-descendants", onPress: close, style: { position: "absolute", inset: 0, backgroundColor: resolveScrim(environment.theme) } }), _jsxs(View, { pointerEvents: "box-none", accessibilityViewIsModal: true, onAccessibilityEscape: close, style: { position: "absolute", top, left: 0, right: 0, direction: environment.direction, maxHeight: Math.max(0, height - top - (insets.bottom ?? 0) - tokens.spacing.sm) }, children: [_jsxs(ScrollView, { style: { flexShrink: 1 }, keyboardShouldPersistTaps: "handled", showsVerticalScrollIndicator: false, children: [_jsx(Pressable, { accessible: false, importantForAccessibility: "no-hide-descendants", onPress: close, style: { position: "absolute", inset: 0 } }), _jsxs(View, { pointerEvents: "box-none", style: { gap: holdMenuRecipe.gap }, onLayout: event => { const next = event.nativeEvent.layout.height; setContentHeight(held => steadySize(held, next)); }, children: [menuAbove ? menu : null, picker.options.length ? _jsx(View, { style: { marginStart: startInset, marginEnd: endInset, backgroundColor: colors.bg, borderRadius: picker.more && !("onPress" in picker.more) ? tokens.radius.lg : tokens.radius.full, minHeight: holdMenuRecipe.stripHeight, justifyContent: "center", paddingHorizontal: tokens.spacing.xs }, children: _jsx(ReactionPicker, { ...picker, ...(picker.more && "onPress" in picker.more ? { more: { label: picker.more.label, onPress: queueMore } } : {}), layout: "strip", onValueChange: value => { if (departedRef.current)
                                                                return; picker.onValueChange(value); close(); } }) }) : null, _jsx(View, { style: [previewPlace, previewSurface ? { backgroundColor: colors.bg, borderRadius: tokens.radius.lg, padding: surfacePadding } : null], children: _jsx(View, { style: { maxHeight: previewRoom, ...(previewHeight > previewRoom ? { overflow: "hidden", borderRadius: previewSurface ? 0 : chatMessageRecipe.bubbleRadius } : {}) }, children: _jsx(View, { testID: "hjm-hold-menu-preview", onLayout: event => { const next = event.nativeEvent.layout.height; setPreviewHeight(held => steadySize(held, next)); }, children: _jsx(HoldMenuPreviewContext.Provider, { value: true, children: asDeclared(previewSurface ? _jsx(RaisedSurfaceContext.Provider, { value: false, children: children }) : children) }) }) }) }), menuAbove ? null : menu] })] }), _jsx(View, { ref: firstAction, accessible: true, accessibilityRole: "button", accessibilityLabel: closeLabel, accessibilityActions: [{ name: "activate" }], onAccessibilityAction: event => { if (event.nativeEvent.actionName === "activate")
                                            close(); }, style: { position: "absolute", top: 0, start: 0, width: 1, height: 1, overflow: "hidden" } })] })] }) }) })] });
}
/** ChatMessage strips its summary before spreading the rest into the hold menu. */
export function omitReactionSummary({ summary: _summary, ...rest }) {
    return rest;
}
/**
 * Current reactions as one button beside the time; pressing it opens the hold menu. The pill is the single target and
 * carries the product's label, so per-emoji parts are not separate elements. hitSlop extends the 24pt pill to the 44pt
 * touch target without changing the timeline row height.
 */
export function ReactionSummaryButton({ label, items, selected, disabled, onPress }) {
    const { colors, tokens } = useHjmNativeTheme();
    const r = chatMessageRecipe.reactionSummary;
    const mine = items.some(item => item.id === selected);
    const slop = Math.max(0, (control.minTouchTarget - r.minHeight) / 2);
    return _jsx(Pressable, { accessibilityRole: "button", accessibilityLabel: label, accessibilityState: { disabled }, disabled: disabled, onPress: onPress, hitSlop: { top: slop, bottom: slop }, style: ({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: r.itemGap, minHeight: r.minHeight, paddingHorizontal: r.paddingInline, borderRadius: tokens.radius.full, borderWidth: 1, borderColor: mine ? colors.contentBrand : colors.border, backgroundColor: pressed ? colors.surfaceAlt : colors.surface, opacity: disabled ? 0.5 : 1 }), children: items.map(item => _jsxs(View, { style: { flexDirection: "row", alignItems: "center", gap: r.emojiGap }, children: [_jsx(Text, { variant: "caption", children: item.emoji }), item.showCount ? _jsx(Text, { variant: "caption", children: String(item.count) }) : null] }, item.id)) });
}
const attachedOverlap = (overText) => chatMessageRecipe.attachedReactions[overText ? "textOverlap" : "overlap"];
/** How far the attached reactions reach below the bubble. */
export const attachedReactionsReach = (overText) => chatMessageRecipe.attachedReactions.height - attachedOverlap(overText);
/**
 * The reactions on the bubble's own lower edge (Instagram, 2026-12-29): up to three different emoji and how many people
 * reacted once there is more than one.
 */
export function AttachedReactions({ label, items, disabled, overText, onPress }) {
    const { colors, tokens } = useHjmNativeTheme();
    const r = chatMessageRecipe.attachedReactions;
    const total = items.reduce((sum, item) => sum + item.count, 0);
    const slop = Math.max(0, (control.minTouchTarget - r.height) / 2);
    const content = _jsxs(_Fragment, { children: [items.slice(0, r.maxEmoji).map(item => _jsx(FixedGlyph, { fontSize: r.emojiSize, lineHeight: r.emojiSize + 4, children: item.emoji }, item.id)), total > 1 ? _jsx(Text, { variant: "label", children: String(total) }) : null] });
    const pill = (pressed) => ({
        flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: r.itemGap, height: r.height, paddingHorizontal: r.paddingInline,
        borderRadius: tokens.radius.full, borderWidth: r.borderWidth, borderColor: colors.border, backgroundColor: pressed ? colors.surfaceAccent : colors.bg,
        // The margins cancel its height: the time beside the bubble stays on the bubble's own last line.
        marginStart: r.inset, marginTop: -attachedOverlap(overText), marginBottom: -attachedReactionsReach(overText),
    });
    return onPress
        ? _jsx(Pressable, { accessibilityRole: "button", accessibilityLabel: label, accessibilityState: { disabled }, disabled: disabled, onPress: onPress, hitSlop: { bottom: slop, left: slop, right: slop }, style: ({ pressed }) => pill(pressed), children: content })
        : _jsx(View, { accessible: true, accessibilityRole: "text", accessibilityLabel: label, style: pill(false), children: content });
}
/**
 * Read-only counts (`summary.readOnly`, 2026-10-18 Utilverse guests who cannot react): the same place and items as
 * the pill, as plain caption text without the pill surface or press target. One text element carries the product
 * label, so screen readers read the counts once and not as a button.
 */
export function ReactionSummaryText({ label, items }) {
    const r = chatMessageRecipe.reactionSummary;
    return _jsx(View, { accessible: true, accessibilityRole: "text", accessibilityLabel: label, style: { flexDirection: "row", alignItems: "center", gap: r.itemGap, minHeight: r.minHeight }, children: items.map(item => _jsxs(View, { style: { flexDirection: "row", alignItems: "center", gap: r.emojiGap }, children: [_jsx(Text, { variant: "caption", children: item.emoji }), item.showCount ? _jsx(Text, { variant: "caption", tone: "muted", children: String(item.count) }) : null] }, item.id)) });
}
//# sourceMappingURL=message-reactions.js.map