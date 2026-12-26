import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { PendingContent } from "./internal/pending-content.js";
import { authScreenRecipe, resolveAuthScreenDescriptor, validateAuthScreenHeroDescriptor, validateAuthScreenPolicyLinks, } from "@hjmds/design-contracts/components/auth-screen";
import { initialFocusDefaults, screenHeaderRecipe, screenPatternRecipe, validateScreenExit } from "@hjmds/design-contracts/screen-patterns";
import { Fragment, useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ScreenExitButton } from "./internal/screen-exit.js";
import { Heading } from "./heading.js";
import { InitialFocusProvider, useInitialFocusScope } from "./internal/initial-focus.js";
import { AuthScreenHeroContext } from "./internal/slot-contexts.js";
import { InheritedTextAlignContext } from "./internal/text-align.js";
import { resolveScreenBottomPadding } from "./internal/screen-footer.js";
import { KeyboardAvoidanceContext, NestedKeyboardOwnersContext, useInsideKeyboardAvoidance, useKeyboardAvoidanceHost } from "./keyboard.js";
import { useFocusedInputReveal, useRevealWithGlide } from "./internal/focused-input-reveal.js";
import { KeyboardGlideContext, measurePlace, useCutInset, useGlidePart } from "./internal/keyboard-glide.js";
import { Text } from "./primitives.js";
import { Animated, Platform, Pressable, ScrollView, View, useWindowDimensions, } from "react-native";
import { useHjmNativeTheme } from "./provider.js";
import { steadySize, useContainerWidth, useMeasureBeforePaint } from "./internal/use-measure-before-paint.js";
function AuthActionCard({ children, style, onLayout }) {
    const theme = useHjmNativeTheme();
    return _jsx(View, { onLayout: onLayout, style: [{ width: "100%", backgroundColor: theme.colors.bg,
                // The login card uses the same lg surface role as Web; provider buttons keep
                // their separate branding recipe and pending keeps the mounted action block.
                borderRadius: theme.designProfile?.tokens.radius.lg ?? authScreenRecipe.mainCard.radius,
                padding: authScreenRecipe.mainCard.padding }, style], children: children });
}
/** The ScreenLayout centered header band: equal side columns keep the title centered beside the exit. */
function AuthScreenHeader({ title, exit, paddingInline = screenPatternRecipe.padding }) {
    // Before the first paint, as ScreenLayout: a long title was first wrapped without the side columns (2026-12-23).
    const exitRef = useRef(null);
    const { width: exitWidth, onWidthLayout } = useContainerWidth(exitRef, undefined);
    const sideWidth = exit ? exitWidth ?? 0 : 0;
    return _jsxs(View, { style: { minHeight: screenHeaderRecipe.minHeight, paddingHorizontal: paddingInline, paddingVertical: screenHeaderRecipe.paddingVertical, flexDirection: "row", alignItems: "center", gap: screenPatternRecipe.itemGap }, children: [_jsx(View, { style: { width: sideWidth, flexShrink: 0, alignItems: "flex-start" }, children: _jsx(View, { ref: exitRef, onLayout: event => onWidthLayout(event.nativeEvent.layout.width), style: { alignSelf: "flex-start", flexShrink: 0, flexDirection: "row", alignItems: "center" }, children: exit ? _jsx(ScreenExitButton, { ...exit }) : null }) }), _jsx(View, { style: { flex: 1, minWidth: 0, alignItems: "center" }, children: title === undefined ? null : _jsx(Heading, { level: screenHeaderRecipe.centeredTitleLevel, semanticLevel: 1, align: "center", children: title }) }), _jsx(View, { style: { width: sideWidth, flexShrink: 0 } })] });
}
/**
 * Two regions: hero + main stay one vertically centred block, the footer sits at
 * the bottom. Content taller than the viewport scrolls instead of pushing the
 * footer off screen — that is why the outer element is a ScrollView whose content
 * container grows.
 * Review forms must accept submit taps while focused; iOS owns the keyboard scroll inset
 * so a product does not have to wrap this in another keyboard-avoiding view.
 * Safe areas follow ScreenLayout: the host owns the top edge and `safeAreaBottom` the bottom. iOS automatic content
 * inset adjustment is off because it added the home-indicator inset on iOS only, on top of paddingBlock, which made
 * every product add its own Android inset (spint) or wrap the layout (diairy, utilverse) — 2026-10-17.
 *
 * `arrangement="question"` (2026-12-22): the title starts at the top, `main` is the body under it, and `actions` stay at
 * the bottom outside the ScrollView. Its keyboard handling is ScreenLayout's (the root pads by the real overlap), since
 * the ScrollView's own inset would leave the pinned buttons under the keyboard.
 */
export function AuthScreenLayout({ title, exit, backdrop, hero, main, actions, footer, notice, density, arrangement, hasFooter, pendingLabel, mainCard = false, safeAreaBottom = 0, layoutStyle, testID, initialFocus = initialFocusDefaults.auth, }) {
    if (title !== undefined && !title.trim())
        throw new TypeError("AuthScreenLayout title must not be empty");
    if (exit)
        validateScreenExit(exit, false);
    const hasHeader = title !== undefined || exit !== undefined;
    const MainContainer = mainCard ? AuthActionCard : View;
    const resolved = resolveAuthScreenDescriptor({
        ...(density === undefined ? {} : { density }),
        ...(arrangement === undefined ? {} : { arrangement }),
        ...(hasFooter === undefined ? {} : { hasFooter }),
    });
    const question = resolved.arrangement === "question";
    // Either would silently disappear in the other arrangement.
    if (!question && actions !== undefined)
        throw new TypeError('AuthScreenLayout actions requires arrangement="question"');
    if (question && mainCard)
        throw new TypeError('AuthScreenLayout mainCard belongs to arrangement="centered"');
    const showFooter = resolved.hasFooter && footer !== undefined && footer !== null;
    const pending = pendingLabel !== undefined;
    if (pending && !pendingLabel.trim())
        throw new TypeError("AuthScreen pendingLabel must not be empty");
    if (!Number.isFinite(safeAreaBottom) || safeAreaBottom < 0)
        throw new RangeError("AuthScreenLayout safeAreaBottom must be non-negative");
    const scrollRef = useRef(null);
    // iOS pads the overlap itself (automaticallyAdjustKeyboardInsets), which clears the home indicator: only a flag there.
    // The ScrollView class exposes its host view (with measureInWindow) through getNativeScrollRef.
    const keyboardHost = useMemo(() => ({ get current() { return scrollRef.current?.getNativeScrollRef?.() ?? null; } }), []);
    const insideAvoidance = useInsideKeyboardAvoidance();
    const { overlap: centeredOverlap, onHostLayout: onCenteredLayout } = useKeyboardAvoidanceHost(keyboardHost, !question);
    // Android has no such inset, and an edge-to-edge window keeps its height under the keyboard: the content's end makes the
    // room here (2026-12-25 Diairy review login, its fields and button lay under the keyboard with nothing to scroll). A
    // window that shrinks by itself has no overlap.
    const android = Platform.OS === "android";
    const centeredRoom = android && !insideAvoidance ? centeredOverlap : 0;
    const [viewportHeight, setViewportHeight] = useState(0);
    const rootRef = useRef(null);
    const avoidKeyboard = question && !insideAvoidance;
    const { overlap, glide, nestedOwners, onHostLayout } = useKeyboardAvoidanceHost(rootRef, avoidKeyboard);
    // As ScreenLayout: the actions go up with the keyboard and the body, read from the top, is cut once they have arrived.
    const outerGlide = useContext(KeyboardGlideContext);
    const glideScope = !question ? null : avoidKeyboard ? glide.scope : insideAvoidance ? outerGlide : null;
    const actionsRef = useRef(null);
    const actionsPaddingAt = (keyboardHeight) => resolveScreenBottomPadding(authScreenRecipe.question.paddingBlockEnd, safeAreaBottom, keyboardHeight > 0);
    const bodyRoomLost = (from, to) => (glideScope?.roomLost(from, to) ?? 0)
        - (avoidKeyboard ? actionsPaddingAt(from.inset) - actionsPaddingAt(to.inset) : 0);
    const actionsGlide = useGlidePart(glideScope, { measure: () => measurePlace(actionsRef, rootRef), predict: (from, to) => -bodyRoomLost(from, to) });
    const focusedInputReveal = useFocusedInputReveal(scrollRef, question
        ? { enabled: avoidKeyboard, mode: "keyboard", pendingCut: () => glide.pending(bodyRoomLost) }
        // iOS insets the centered scroller for the keyboard and shows the field itself, but only as the keyboard comes. The
        // viewport keeps its height under it.
        : { enabled: Platform.OS === "ios" || (android && !insideAvoidance), mode: "keyboard", covered: centeredOverlap, systemReveals: !android });
    useRevealWithGlide(focusedInputReveal, glide, overlap);
    const cutInset = useCutInset(glide.layout.inset);
    // Android reports the keyboard once it stands; the field can be scrolled to when the room for it is in the content.
    useLayoutEffect(() => { if (centeredRoom > 0)
        focusedInputReveal.onRise(); }, [centeredRoom, focusedInputReveal]);
    const { height: windowHeight } = useWindowDimensions();
    const { colors, designProfile } = useHjmNativeTheme();
    const ground = glideScope?.ground ?? (designProfile?.material.canvas ? undefined : colors.bg);
    const restingPadding = resolveScreenBottomPadding(resolved.paddingBlock, safeAreaBottom, false);
    // The keyboard covers the system bar, so its padding is not added to the room.
    const paddingBottom = centeredOverlap > 0 ? resolved.paddingBlock + centeredRoom : restingPadding;
    const focusScope = useInitialFocusScope({ mode: initialFocus });
    const hasNotice = notice !== undefined && notice !== null && notice !== false;
    const [noticeHeight, setNoticeHeight] = useState(0);
    // Once per mounted notice and before its first paint: from onLayout alone the centred block jumped up and came back.
    const noticeRef = useRef(null);
    const measuredNotice = useRef(null);
    useMeasureBeforePaint(noticeRef, () => hasNotice && measuredNotice.current !== noticeRef.current, ({ height }) => {
        measuredNotice.current = noticeRef.current;
        setNoticeHeight(held => steadySize(held, height));
    });
    const scene = backdrop === undefined || backdrop === null ? null : (_jsx(View, { pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }, children: backdrop }));
    const heroContext = useMemo(() => ({ density: resolved.density, arrangement: resolved.arrangement }), [resolved.density, resolved.arrangement]);
    if (question) {
        const recipe = authScreenRecipe.question;
        const column = { width: "100%", maxWidth: resolved.maxWidth, alignSelf: "center" };
        return (_jsx(InitialFocusProvider, { scope: focusScope, children: _jsx(KeyboardGlideContext.Provider, { value: null, children: _jsx(KeyboardAvoidanceContext.Provider, { value: insideAvoidance || avoidKeyboard, children: _jsx(NestedKeyboardOwnersContext.Provider, { value: nestedOwners, children: _jsxs(View, { ref: rootRef, testID: testID, onLayout: onHostLayout, onTouchStart: focusScope.onTouchStart, style: [{ flex: 1, paddingBottom: glide.layout.inset }, layoutStyle], children: [hasHeader ? _jsx(AuthScreenHeader, { title: title, exit: exit, paddingInline: resolved.paddingInline }) : null, _jsxs(ScrollView, { ref: scrollRef, style: { flex: 1 }, keyboardShouldPersistTaps: "handled", keyboardDismissMode: "on-drag", scrollEventThrottle: 16, onFocus: focusedInputReveal.focusProps.onFocus, onScroll: focusedInputReveal.onScroll, onLayout: focusedInputReveal.onLayoutChange, onContentSizeChange: focusedInputReveal.onLayoutChange, ...cutInset, scrollToOverflowEnabled: glide.rising, contentContainerStyle: { flexGrow: 1, paddingHorizontal: resolved.paddingInline, paddingTop: recipe.paddingBlockStart, paddingBottom: recipe.actionsGap }, children: [scene, _jsxs(View, { style: [column, { flexGrow: 1, flexShrink: 0, gap: resolved.mainGap }], children: [_jsx(AuthScreenHeroContext.Provider, { value: heroContext, children: _jsx(View, { style: { width: "100%", alignItems: "flex-start", gap: resolved.heroGap }, children: hero }) }), _jsx(View, { style: { flexGrow: 1, width: "100%" }, children: main })] })] }), _jsx(Animated.View, { pointerEvents: "box-none", collapsable: false, onLayout: actionsGlide.refresh, style: { transform: [{ translateY: actionsGlide.shift }] }, children: _jsxs(View, { ref: actionsRef, collapsable: false, style: { paddingHorizontal: resolved.paddingInline, paddingBottom: actionsPaddingAt(glide.layout.inset), ...actionsGlide.fixedStyle }, children: [actionsGlide.moving && scene === null && ground !== undefined ? _jsx(View, { testID: "hjm-auth-actions-cover", pointerEvents: "none", style: { position: "absolute", top: 0, bottom: -windowHeight, left: 0, right: 0, backgroundColor: ground } }) : null, _jsxs(View, { style: [column, { gap: resolved.footerGap }], children: [hasNotice ? notice : null, actions === undefined || actions === null ? null : _jsx(PendingContent, { pending: pending, label: pendingLabel ?? "", children: actions }), showFooter ? footer : null] })] }) })] }) }) }) }) }));
    }
    const scroll = (_jsxs(ScrollView, { ref: scrollRef, onTouchStart: focusScope.onTouchStart, 
        // With a header the outer View takes the placement; the ScrollView only fills the rest.
        style: hasHeader ? { flex: 1 } : [{ flex: 1 }, layoutStyle], testID: testID, keyboardShouldPersistTaps: "handled", keyboardDismissMode: Platform.OS === "ios" ? "interactive" : "on-drag", automaticallyAdjustKeyboardInsets: true, scrollEventThrottle: 16, onLayout: android ? event => { setViewportHeight(event.nativeEvent.layout.height); onCenteredLayout(); } : undefined, onFocus: focusedInputReveal.focusProps.onFocus, onScroll: focusedInputReveal.onScroll, onContentSizeChange: focusedInputReveal.onLayoutChange, contentContainerStyle: {
            flexGrow: 1,
            // Longer by what the end's padding gained: the centred block stays where it was and only scrolls.
            ...(centeredRoom > 0 ? { minHeight: viewportHeight + paddingBottom - restingPadding } : {}),
            paddingHorizontal: resolved.paddingInline,
            paddingTop: resolved.paddingBlock,
            paddingBottom,
        }, children: [scene, _jsxs(View, { style: {
                    flexGrow: 1,
                    flexShrink: 0,
                    width: "100%",
                    maxWidth: resolved.maxWidth,
                    alignSelf: "center",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: resolved.mainGap,
                }, children: [hasNotice ? _jsx(View, { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", pointerEvents: "none", style: { height: noticeHeight } }) : null, _jsx(AuthScreenHeroContext.Provider, { value: heroContext, children: _jsx(InheritedTextAlignContext.Provider, { value: "center", children: _jsx(View, { style: { width: "100%", alignItems: "center", gap: resolved.heroGap }, children: hero }) }) }), _jsx(MainContainer, { onLayout: focusedInputReveal.onLayoutChange, style: { width: "100%" }, children: _jsx(PendingContent, { pending: pending, label: pendingLabel ?? "", children: main }) }), hasNotice ? _jsx(View, { ref: noticeRef, style: { width: "100%" }, onLayout: event => { const { height } = event.nativeEvent.layout; setNoticeHeight(held => steadySize(held, height)); }, children: notice }) : null] }), showFooter ? (_jsx(View, { style: {
                    width: "100%",
                    maxWidth: resolved.maxWidth,
                    alignSelf: "center",
                    alignItems: "center",
                    marginTop: resolved.footerGap,
                }, children: footer })) : null] }));
    return (_jsx(InitialFocusProvider, { scope: focusScope, children: hasHeader ? _jsxs(View, { style: [{ flex: 1 }, layoutStyle], children: [_jsx(AuthScreenHeader, { title: title, exit: exit }), scroll] }) : scroll }));
}
/**
 * The `hero` slot content: mark, eyebrow, tagline and one description line. Type
 * steps, tones and gaps come from `authScreenRecipe.hero`, matching Web.
 */
export function AuthScreenHero({ mark, title, eyebrow, description, headingLevel = 1 }) {
    validateAuthScreenHeroDescriptor({ title, ...(eyebrow === undefined ? {} : { eyebrow }), ...(description === undefined ? {} : { description }), headingLevel });
    const theme = useHjmNativeTheme();
    const { titleVariant: variant, titleWeight, arrangement } = resolveAuthScreenDescriptor(useContext(AuthScreenHeroContext));
    const recipe = authScreenRecipe.hero;
    // Fragment: mark and copy are direct children of the hero so the recipe hero gap separates them.
    return (_jsxs(Fragment, { children: [mark ? _jsx(View, { children: mark }) : null, _jsxs(View, { style: { width: "100%", alignItems: arrangement === "question" ? "flex-start" : "center" }, children: [eyebrow ? _jsx(Text, { variant: recipe.eyebrow.textVariant, tone: recipe.eyebrow.tone, style: { marginBottom: recipe.eyebrow.gapBelow }, children: eyebrow }) : null, _jsx(Text, { accessibilityRole: "header", variant: variant, tone: recipe.title.tone, style: { fontWeight: titleWeight ?? theme.tokens.typography[variant].fontWeight }, children: title }), description ? _jsx(Text, { variant: recipe.description.textVariant, tone: recipe.description.tone, style: { marginTop: recipe.description.gapAbove }, children: description }) : null] })] }));
}
/**
 * The `footer` slot content: consent notice plus dot-separated policy links. The
 * visible gap between links is `linkGap` + separator + `linkGap`; the 44pt touch
 * target comes from hitSlop, not visible padding (2026-10-17 user report: reduce the link gap).
 */
export function AuthScreenFooter({ notice, links, children }) {
    validateAuthScreenPolicyLinks(links);
    const recipe = authScreenRecipe.footer;
    // Height comes from a background-less minHeight (Android ignores hitSlop outside the parent row);
    // only the inline extension up to the separator uses hitSlop.
    const hitSlop = { left: recipe.linkGap, right: recipe.linkGap };
    return (_jsxs(View, { style: { width: "100%", alignItems: "center", gap: recipe.noticeGap }, children: [notice ? _jsx(Text, { variant: recipe.notice.textVariant, tone: recipe.notice.tone, children: notice }) : null, _jsx(View, { style: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", alignItems: "center", columnGap: recipe.linkGap }, children: links.map((link, index) => (_jsxs(Fragment, { children: [index > 0 ? _jsx(Text, { variant: recipe.link.textVariant, tone: recipe.notice.tone, accessible: false, importantForAccessibility: "no", children: recipe.separator }) : null, _jsx(Pressable, { accessibilityRole: "link", accessibilityLabel: link.label, ...(link.accessibilityHint === undefined ? {} : { accessibilityHint: link.accessibilityHint }), hitSlop: hitSlop, onPress: link.onPress, style: { minHeight: authScreenRecipe.footerMinTouchTarget, justifyContent: "center" }, children: _jsx(Text, { variant: recipe.link.textVariant, tone: recipe.link.tone, style: { textDecorationLine: recipe.link.underline ? "underline" : "none" }, children: link.label }) })] }, `${index}:${link.label}`))) }), children] }));
}
export { authScreenRecipe };
//# sourceMappingURL=auth-screen.js.map