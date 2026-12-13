import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { resolveDensityDefault } from "@hjmds/design-contracts/components/design-system-provider";
import { getTabNavigationTarget, resolveInitialTabValue, tabsBehaviorDefaults, } from "@hjmds/design-contracts/behaviors";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { resolveBottomNavigationActivation, resolveBottomNavigationConfiguration, resolveBottomNavigationDescriptor, validateBottomNavigationProminence, resolveBottomNavigationInlineActionIndex, validateBottomNavigationLeadingAction, } from "@hjmds/design-contracts/components/bottom-navigation";
import { flattenCollectionItems, validateCollection, } from "@hjmds/design-contracts/components/collection";
import { createLoadMoreController, validateLoadMoreDescriptor, } from "@hjmds/design-contracts/components/load-more";
import { backdrop, shadow, easing, glyph, radius, spacing, } from "@hjmds/design-contracts/foundations";
import { resolveSwipeTabIndicator, resolveTabIndicator, resolveTabsAppearance, sampleTabIndicator, } from "@hjmds/design-contracts/gooey-navigation";
import { bottomNavigationRecipe, counterBadgeRecipe, loadMoreRecipe, menuRecipe, spinnerRecipe, tabsRecipe, topBarRecipe, } from "@hjmds/design-contracts/recipes";
import { Fragment, forwardRef, useCallback, useContext, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, } from "react";
import { AccessibilityInfo, ActivityIndicator, Animated, AppState, Easing, Keyboard, Platform, Pressable, ScrollView, View, findNodeHandle, useWindowDimensions, } from "react-native";
import { assertNoRemovedStyleProps } from "./internal/diagnostics.js";
import { RecipeButton } from "./internal/recipe-button.js";
import { BottomNavigationInsetReporterContext } from "./internal/bottom-navigation-inset.js";
export { BottomNavigationInsetProvider, useBottomNavigationInset, } from "./internal/bottom-navigation-inset.js";
import { isWebRenderer, webOnly, webTabProps } from "./internal/web-a11y.js";
import { Button, IconButton } from "./actions.js";
import { ScreenExitButton } from "./internal/screen-exit.js";
import { validateScreenExit, validateTopBarActionGroup } from "@hjmds/design-contracts/screen-patterns";
import { Spinner } from "./feedback.js";
import { scheduleAfterNativeModalTeardown, shouldAwaitNativeModalDismiss, } from "./internal/modal-lifecycle.js";
import { useControllableState } from "./internal/state.js";
import { minimumTargetStyle, resolveNativeShadowElevation } from "./internal/styles.js";
import { Text } from "./primitives.js";
import { resolveNativeMenuPosition } from "./internal/menu-position.js";
import { HjmNativeProvider, useHjmNativeTheme } from "./provider.js";
import { OverlayPresenter, useOverlaySafeAreaInsets } from "./internal/overlay-containment.js";
import X from "lucide-react-native/icons/x";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { ChosenMark } from "./internal/chosen-mark.js";
import { resolveActiveRowStyle } from "./internal/selection-treatment.js";
function encodedTabId(value) {
    return encodeURIComponent(value);
}
export function getTabId(tabsId, value) {
    return `${tabsId}-tab-${encodedTabId(value)}`;
}
export function getTabPanelId(tabsId, value, mode = "keyed") {
    return mode === "dynamic"
        ? `${tabsId}-panel`
        : `${tabsId}-panel-${encodedTabId(value)}`;
}
export function getDynamicTabPanelId(tabsId) {
    return getTabPanelId(tabsId, "", "dynamic");
}
/** External panel host for products that keep routing, query, or list state outside Tabs. */
export function TabPanel(props) {
    const { tabsId, activeValue, label, children, layoutStyle } = props;
    assertNoRemovedStyleProps("TabPanel", props, ["style"]);
    const dynamic = props.mode === "dynamic";
    const value = dynamic ? activeValue : props.value;
    const selected = value === activeValue;
    const mountPolicy = dynamic
        ? "active"
        : props.mountPolicy ?? tabsBehaviorDefaults.mountPolicy;
    const [visited, setVisited] = useState(selected);
    useEffect(() => {
        if (selected)
            setVisited(true);
    }, [selected]);
    const mounted = dynamic || selected || mountPolicy === "always" ||
        (mountPolicy === "visited" && visited);
    if (!mounted)
        return null;
    return (_jsx(View, { nativeID: getTabPanelId(tabsId, value, dynamic ? "dynamic" : "keyed"), accessibilityLabel: label, accessibilityLabelledBy: getTabId(tabsId, dynamic ? activeValue : value), accessibilityElementsHidden: !selected, importantForAccessibility: selected ? "auto" : "no-hide-descendants", pointerEvents: selected ? "auto" : "none", role: "tabpanel", style: [layoutStyle, selected ? null : { display: "none" }], children: children }));
}
// UI control labels keep the ui font even when their metric variant is body; content still uses reading.
export function Tabs(props) {
    const { id, label, items, value: valueProp, defaultValue, onValueChange, activationMode = tabsBehaviorDefaults.activationMode, mountPolicy = tabsBehaviorDefaults.mountPolicy, panelMode = tabsBehaviorDefaults.panelMode, appearance: suppliedAppearance, swipePosition, orientation = tabsBehaviorDefaults.orientation, direction: directionProp, loop = tabsBehaviorDefaults.loop, size = tabsRecipe.defaults.size, layout = tabsRecipe.defaults.layout, overflow = tabsRecipe.defaults.overflow, indicator = tabsRecipe.defaults.indicator, renderPanels = true, children, layoutStyle, } = props;
    assertNoRemovedStyleProps("Tabs", props, ["style", "tabListStyle"]);
    if (!label.trim())
        throw new TypeError("Tabs label must not be empty");
    if (panelMode === "dynamic" && mountPolicy !== "active") {
        throw new TypeError("Tabs dynamic panelMode requires active mountPolicy");
    }
    if ("options" in props || !Array.isArray(items))
        throw new TypeError("Tabs requires items; options was removed");
    const tabItems = items;
    if (tabItems.length === 0)
        throw new TypeError("Tabs requires at least one option");
    if (!(indicator in tabsRecipe.indicators))
        throw new TypeError(`Unsupported Tabs indicator: ${String(indicator)}`);
    const mark = tabsRecipe.indicators[indicator];
    const filled = (indicator === "filled" || indicator === "solid");
    const theme = useHjmNativeTheme();
    const { colors, environment } = theme;
    const direction = directionProp ?? environment.direction;
    const sizeContract = tabsRecipe.sizes[size];
    const fitted = tabsRecipe.layouts[layout].fitted;
    const scrollable = tabsRecipe.overflow[overflow].scrollable;
    const descriptors = tabItems.map((item) => ({
        id: item.id,
        label: item.label,
        ...(item.disabled === undefined ? {} : { disabled: item.disabled }),
    }));
    const collectionFallback = resolveInitialTabValue(descriptors);
    if (collectionFallback === undefined)
        throw new TypeError("Tabs requires an enabled option");
    if (valueProp !== undefined)
        resolveInitialTabValue(descriptors, valueProp);
    const initialRef = useRef(null);
    if (initialRef.current === null) {
        const initial = resolveInitialTabValue(descriptors, valueProp ?? defaultValue);
        if (initial === undefined)
            throw new TypeError("Tabs requires an enabled option");
        initialRef.current = { value: initial };
    }
    const [storedValue, setSelected] = useControllableState({
        ...(valueProp === undefined ? {} : { value: valueProp }),
        defaultValue: initialRef.current.value,
        ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
    });
    const controlled = valueProp !== undefined;
    const storedValueValid = descriptors.some((item) => item.id === storedValue && !item.disabled);
    const selected = storedValueValid ? storedValue : collectionFallback;
    const [focusValue, setFocusValue] = useState(selected);
    const [visited, setVisited] = useState(() => new Set([selected]));
    const tabRefs = useRef(new Map());
    const appearance = resolveTabsAppearance(suppliedAppearance, theme.designProfile?.interactions.selectionMotion, orientation);
    const movingIndicator = appearance !== "standard" || (orientation === "horizontal" && swipePosition !== undefined);
    const [indicatorRects, setIndicatorRects] = useState({});
    const tabScroll = useRef(null);
    const [tabViewport, setTabViewport] = useState(0);
    const [tabContentWidth, setTabContentWidth] = useState(0);
    const destination = indicatorRects[selected];
    useLayoutEffect(() => {
        if (orientation !== "horizontal" || !scrollable || fitted || !destination || !tabViewport)
            return;
        // Physical RTL offset keeps selected labels visible at 200% scale (iOS showcase).
        const x = Math.max(0, Math.min(destination.x + destination.width / 2 - tabViewport / 2, tabContentWidth - tabViewport));
        tabScroll.current?.scrollTo({ x, animated: false });
    }, [selected, destination, tabViewport, tabContentWidth, direction, orientation, scrollable, fitted]);
    const previousIndicator = useRef(null);
    const progress = useRef(new Animated.Value(1)).current;
    const swipeX = useRef(new Animated.Value(0)).current;
    const swipeWidth = useRef(new Animated.Value(0)).current;
    const [indicatorRecipe, setIndicatorRecipe] = useState(null);
    const recipeRef = useRef(null);
    const progressFrame = useRef(1);
    const interruptedIndicator = useRef(null);
    useLayoutEffect(() => {
        // Track JS-driver presentation in a ref; no React render/layout work per frame.
        const listener = progress.addListener(({ value }) => { progressFrame.current = value; });
        return () => progress.removeListener(listener);
    }, [progress]);
    useLayoutEffect(() => {
        const interrupted = interruptedIndicator.current;
        interruptedIndicator.current = null;
        progress.stopAnimation();
        progress.setValue(1);
        if (swipePosition || appearance === "standard" || !destination) {
            previousIndicator.current = null;
            recipeRef.current = null;
            setIndicatorRecipe(null);
            return;
        }
        const previous = previousIndicator.current;
        const animate = previous && previous.value !== selected && !environment.reducedMotion && AppState.currentState === "active";
        const recipe = resolveTabIndicator(animate ? interrupted ?? previous.rect : destination, destination, appearance);
        recipeRef.current = recipe;
        setIndicatorRecipe(recipe);
        previousIndicator.current = { value: selected, rect: destination };
        if (!animate)
            return;
        progress.setValue(0);
        // Width morphing must use the JS driver; transforms alone would distort the pill corners.
        // Plain sliding translates the shared standard curve; explicit gooey keeps
        // its established native timing so existing consumers do not change feel.
        const animation = Animated.timing(progress, { toValue: 1, duration: recipe.duration, useNativeDriver: false,
            ...(appearance === "slide" ? { easing: Easing.bezier(...easing.standard) } : {}),
        });
        animation.start();
        const stop = () => { animation.stop(); progress.setValue(1); };
        const subscription = AppState.addEventListener("change", state => { if (state !== "active")
            stop(); });
        return () => {
            interruptedIndicator.current = recipeRef.current ? sampleTabIndicator(recipeRef.current, progressFrame.current) : null;
            stop();
            subscription.remove();
        };
    }, [appearance, selected, destination, environment.reducedMotion, progress, swipePosition]);
    useLayoutEffect(() => {
        if (!swipePosition || orientation !== "horizontal")
            return;
        const place = (position = swipePosition.get()) => {
            const rect = resolveSwipeTabIndicator(tabItems.map(item => indicatorRects[item.id]), position);
            if (!rect)
                return;
            swipeX.setValue(rect.x);
            swipeWidth.setValue(rect.width);
        };
        place();
        return swipePosition.subscribe(place);
    }, [swipePosition, indicatorRects, orientation, swipeX, swipeWidth, tabItems]);
    useEffect(() => {
        if (!controlled && !storedValueValid)
            setSelected(collectionFallback);
    }, [collectionFallback, controlled, setSelected, storedValueValid]);
    useEffect(() => {
        if (!descriptors.some((item) => item.id === focusValue && !item.disabled)) {
            setFocusValue(selected);
        }
    }, [descriptors, focusValue, selected]);
    useEffect(() => {
        setVisited((current) => {
            const known = new Set(tabItems.map((item) => item.id));
            const next = new Set([...current].filter((id) => known.has(id)));
            next.add(selected);
            if (next.size === current.size && [...next].every((id) => current.has(id)))
                return current;
            return next;
        });
    }, [tabItems, selected]);
    const focusTab = (target) => {
        setFocusValue(target);
        if (activationMode === "automatic")
            setSelected(target);
        queueMicrotask(() => {
            const node = tabRefs.current.get(target);
            if (!node)
                return;
            // On web the tab is a real focusable element, so DOM focus is what moves
            // the caret; `setAccessibilityFocus` is an iOS/Android-only bridge call.
            if (isWebRenderer) {
                node.focus?.();
                return;
            }
            const handle = findNodeHandle(node);
            if (typeof handle === "number")
                AccessibilityInfo.setAccessibilityFocus(handle);
        });
    };
    const moveFocus = (from, intent) => {
        const target = getTabNavigationTarget(descriptors, from, intent, loop);
        if (target !== undefined)
            focusTab(target);
    };
    // Panel flexGrow preserves intrinsic height in auto-sized stacks; flex:1 collapsed it to zero.
    const hasPanels = renderPanels &&
        (children !== undefined || tabItems.some((item) => item.panel !== undefined));
    return (_jsxs(View, { accessibilityLabel: label, style: [
            {
                direction,
                flexDirection: orientation === "vertical" ? "row" : "column",
                gap: spacing.md,
            },
            layoutStyle,
        ], children: [_jsxs(ScrollView, { ref: tabScroll, onLayout: event => setTabViewport(event.nativeEvent.layout.width), onContentSizeChange: width => setTabContentWidth(width), nativeID: id, accessibilityLabel: label, accessibilityRole: "tablist", horizontal: orientation === "horizontal", scrollEnabled: scrollable && !fitted, showsHorizontalScrollIndicator: false, showsVerticalScrollIndicator: false, contentContainerStyle: [
                    {
                        borderBottomColor: orientation === "horizontal" && mark.listDivider
                            ? resolveColorReference(tabsRecipe.colors.divider, theme.palette)
                            : undefined,
                        borderBottomWidth: orientation === "horizontal" && mark.listDivider
                            ? tabsRecipe.indicatorHeight / 2
                            : 0,
                        borderEndColor: orientation === "vertical" && mark.listDivider
                            ? resolveColorReference(tabsRecipe.colors.divider, theme.palette)
                            : undefined,
                        borderEndWidth: orientation === "vertical" && mark.listDivider
                            ? tabsRecipe.indicatorHeight / 2
                            : 0,
                        // The filled pill keeps tabsRecipe.gap between tabs so neighbouring pills never touch.
                        gap: filled ? tabsRecipe.gap : undefined,
                        direction,
                        flexGrow: fitted ? 1 : 0,
                        flexDirection: orientation === "vertical" ? "column" : "row",
                        // The divider lives on the content container, so it must span the viewport like Web .hjm-tabs__list;
                        // content-width containers cut it off after the last tab (2026-10-17 review N7).
                        minWidth: orientation === "horizontal" ? tabViewport : undefined,
                    },
                ], children: [movingIndicator && (indicatorRecipe || swipePosition) ? _jsx(Animated.View, { pointerEvents: "none", accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: {
                            // The filled pill spans the tab height and moves behind the labels (rendered before the tabs).
                            ...(filled && mark.background
                                ? { position: "absolute", top: 0, bottom: 0, borderRadius: theme.tokens.radius[mark.radius], backgroundColor: resolveColorReference(mark.background, theme.palette) }
                                : { position: "absolute", bottom: 0, height: appearance === "gooey" ? 6 : tabsRecipe.indicatorHeight, borderRadius: theme.tokens.radius.full, backgroundColor: resolveColorReference(tabsRecipe.colors.indicator, theme.palette) }),
                            left: swipePosition ? swipeX : progress.interpolate({ inputRange: [...indicatorRecipe.input], outputRange: [...indicatorRecipe.x] }),
                            width: swipePosition ? swipeWidth : progress.interpolate({ inputRange: [...indicatorRecipe.input], outputRange: [...indicatorRecipe.width] }),
                        } }) : null, tabItems.map((item) => {
                        const active = selected === item.id;
                        return (_jsxs(Pressable, { onLayout: orientation === "horizontal" ? event => {
                                const { x, width } = event.nativeEvent.layout;
                                if (width <= 0)
                                    return;
                                setIndicatorRects(current => current[item.id]?.x === x && current[item.id]?.width === width ? current : { ...current, [item.id]: { x, width } });
                            } : undefined, nativeID: id ? getTabId(id, item.id) : undefined, role: Platform.OS === "ios" ? "button" : "tab", ref: (node) => {
                                if (node)
                                    tabRefs.current.set(item.id, node);
                                else
                                    tabRefs.current.delete(item.id);
                            }, accessibilityActions: [
                                { name: "activate" },
                                { name: "increment" },
                                { name: "decrement" },
                            ], accessibilityLabel: item.badge
                                ? `${item.label}, ${item.badgeAccessibilityLabel ?? item.badge}`
                                : item.label, accessibilityRole: "tab", accessibilityState: { disabled: item.disabled === true, selected: active }, ...webOnly(webTabProps({
                                selected: active,
                                disabled: item.disabled === true,
                                // aria-controls must name a rendered panel; a Tabs without
                                // panels has nothing for it to point at.
                                controls: id && hasPanels ? getTabPanelId(id, item.id, panelMode) : undefined,
                                focused: focusValue === item.id,
                                orientation,
                                direction,
                                onActivate: () => {
                                    setFocusValue(item.id);
                                    setSelected(item.id);
                                },
                                onMoveFocus: (intent) => moveFocus(item.id, intent),
                            })), disabled: item.disabled, onAccessibilityAction: (event) => {
                                if (item.disabled)
                                    return;
                                const action = event.nativeEvent.actionName;
                                if (action === "activate")
                                    setSelected(item.id);
                                else if (action === "increment")
                                    moveFocus(item.id, "next");
                                else if (action === "decrement")
                                    moveFocus(item.id, "previous");
                            }, onFocus: () => {
                                if (item.disabled)
                                    return;
                                setFocusValue(item.id);
                                if (activationMode === "automatic")
                                    setSelected(item.id);
                            }, onPress: () => {
                                if (item.disabled)
                                    return;
                                setFocusValue(item.id);
                                setSelected(item.id);
                            }, style: ({ pressed }) => [
                                minimumTargetStyle,
                                {
                                    alignItems: "center",
                                    backgroundColor: pressed
                                        ? resolveColorReference(tabsRecipe.states.pressedBackground, theme.palette)
                                        : filled && active && mark.background && !(movingIndicator && (indicatorRecipe || swipePosition))
                                            ? resolveColorReference(mark.background, theme.palette)
                                            : "transparent",
                                    ...(filled && mark.radius ? { borderRadius: theme.tokens.radius[mark.radius] } : {}),
                                    direction,
                                    flex: fitted ? 1 : undefined,
                                    flexDirection: "row",
                                    gap: tabsRecipe.gap,
                                    justifyContent: "center",
                                    minHeight: sizeContract.minHeight,
                                    opacity: item.disabled ? tabsRecipe.states.disabledOpacity : 1,
                                    paddingHorizontal: sizeContract.paddingHorizontal,
                                    position: "relative",
                                },
                            ], children: [item.renderLeading ? (_jsx(View, { accessibilityElementsHidden: true, accessible: false, importantForAccessibility: "no-hide-descendants", children: item.renderLeading({
                                        selected: active,
                                        disabled: item.disabled === true,
                                        color: resolveColorReference(active ? mark.selectedContent : tabsRecipe.colors.idle, theme.palette),
                                        size: glyph[tabsRecipe.icon.glyph],
                                    }) })) : null, _jsx(Text, { fontRole: "ui", align: "center", style: {
                                        color: resolveColorReference(active ? mark.selectedContent : tabsRecipe.colors.idle, theme.palette),
                                        fontWeight: active
                                            ? tabsRecipe.label.selectedFontWeight
                                            : tabsRecipe.label.fontWeight,
                                    }, variant: sizeContract.textVariant, children: item.label }), item.badge ? (_jsx(View, { accessible: false, style: {
                                        backgroundColor: colors.bg,
                                        borderRadius: radius.full,
                                        paddingHorizontal: spacing.xs,
                                    }, children: _jsx(Text, { align: "center", tone: "brand", variant: "caption", children: item.badge }) })) : null, active && !filled && (!movingIndicator || (!indicatorRecipe && !swipePosition)) ? (_jsx(View, { accessibilityElementsHidden: true, accessible: false, importantForAccessibility: "no-hide-descendants", style: {
                                        backgroundColor: resolveColorReference(tabsRecipe.colors.indicator, theme.palette),
                                        ...(orientation === "horizontal"
                                            ? {
                                                bottom: -tabsRecipe.indicatorHeight / 2,
                                                height: tabsRecipe.indicatorHeight,
                                                left: 0,
                                                right: 0,
                                            }
                                            : {
                                                bottom: 0,
                                                end: -tabsRecipe.indicatorHeight / 2,
                                                top: 0,
                                                width: tabsRecipe.indicatorHeight,
                                            }),
                                        position: "absolute",
                                    } })) : null] }, item.id));
                    })] }), hasPanels ? panelMode === "dynamic" ? (_jsx(View, { accessibilityLabel: tabItems.find((item) => item.id === selected)?.panelAccessibilityLabel, accessibilityLabelledBy: id ? getTabId(id, selected) : undefined, nativeID: id ? getDynamicTabPanelId(id) : undefined, importantForAccessibility: "yes", role: "tabpanel", style: { flexGrow: 1, flexShrink: 1 }, children: tabItems.find((item) => item.id === selected)?.panel ?? children?.(selected) })) : tabItems.map((item) => {
                const active = item.id === selected;
                const mounted = mountPolicy === "always" ||
                    (mountPolicy === "visited" && (visited.has(item.id) || active)) ||
                    (mountPolicy === "active" && active);
                if (!mounted)
                    return null;
                return (_jsx(View, { accessibilityLabel: item.panelAccessibilityLabel, accessibilityLabelledBy: id ? getTabId(id, item.id) : undefined, nativeID: id ? getTabPanelId(id, item.id) : undefined, importantForAccessibility: active ? "yes" : "no-hide-descendants", role: "tabpanel", style: { display: active ? "flex" : "none", flexGrow: 1, flexShrink: 1 }, children: item.panel ?? children?.(item.id) }, item.id));
            }) : null] }));
}
function useBottomNavigationKeyboardVisible() {
    const [visible, setVisible] = useState(() => Keyboard.isVisible());
    useEffect(() => {
        const show = Keyboard.addListener("keyboardDidShow", () => setVisible(true));
        const hide = Keyboard.addListener("keyboardDidHide", () => setVisible(false));
        return () => {
            show.remove();
            hide.remove();
        };
    }, []);
    return visible;
}
/** Router-owned persistent destinations; activation emits intent without mutating selection. */
export function BottomNavigation({ descriptor, onActivate, onLongActivate, renderIcon, renderBadge, getItemTestID, primaryAction, leadingAction, configuration = {}, safeAreaBottom = 0, placement = "inline", layoutStyle, ...removedProps }) {
    assertNoRemovedStyleProps("BottomNavigation", removedProps, ["style", "surfaceStyle", "listStyle", "primaryActionStyle"]);
    const resolved = resolveBottomNavigationDescriptor(descriptor);
    if (!Number.isFinite(safeAreaBottom) || safeAreaBottom < 0) {
        throw new RangeError("BottomNavigation safeAreaBottom must be non-negative");
    }
    if (placement !== "inline" && placement !== "overlay") {
        throw new TypeError(`Unsupported BottomNavigation placement: ${String(placement)}`);
    }
    const theme = useHjmNativeTheme();
    const presentation = resolveBottomNavigationConfiguration({
        ...configuration,
        direction: configuration.direction ?? theme.environment.direction,
    }, resolved.items.length);
    validateBottomNavigationProminence(resolved.items, presentation);
    const hasLeadingAction = leadingAction !== undefined && leadingAction !== null && leadingAction !== false;
    validateBottomNavigationLeadingAction(hasLeadingAction, presentation);
    const capsule = presentation.presentation === "capsule";
    const inlinePrimaryAction = capsule && presentation.primaryActionPlacement === "inline" && primaryAction
        ? primaryAction : null;
    const inlineActionIndex = resolveBottomNavigationInlineActionIndex(resolved.items.length);
    const tile = presentation.selection === "tile";
    const tileRecipe = bottomNavigationRecipe.selectionTile;
    const raised = tile && presentation.surface === "raised";
    const raisedRecipe = bottomNavigationRecipe.raisedSurface;
    // Hidden labels keep the item's accessibilityLabel; only the visible Text row is dropped.
    const labelsVisible = presentation.labels === "visible";
    const expandedLabels = theme.environment.textScale >= 1.5 || resolved.items.length > 4;
    // Controlled providers bake scale into Text's style, so the native multiplier
    // prop cannot enforce the recipe limit (BT-QA-021). Scope labels only; AX names stay.
    const labelTextScale = Math.min(theme.environment.textScale, bottomNavigationRecipe.largeText.maxFontSizeMultiplier);
    const keyboardVisible = useBottomNavigationKeyboardVisible();
    const density = bottomNavigationRecipe.density[presentation.density];
    const presentationRecipe = bottomNavigationRecipe.presentations[presentation.presentation];
    // Floating/capsule presentations own elevation; a flat bar must never gain
    // one just because a profile has a floating token. Keep router state outside.
    // The raised plank's lower edge is its elevation; a floating shadow under it reads as two objects.
    const surfaceShadow = presentationRecipe.shadow && !raised
        ? theme.designProfile?.tokens.shadow.floating ?? presentationRecipe.shadow
        : null;
    const centerGap = bottomNavigationRecipe.distributions[presentation.distribution].centerGap;
    // `shape` reframes the floating surface (radius + inner padding); `standard` keeps the presentation recipe.
    const shapeRecipe = presentation.shape === "standard"
        ? null
        : bottomNavigationRecipe.shapes[presentation.shape];
    const surfaceRadius = shapeRecipe
        ? theme.tokens.radius[shapeRecipe.radius]
        : presentationRecipe.radius ? theme.tokens.radius[presentationRecipe.radius] : 0;
    const surfacePadding = shapeRecipe?.surfacePadding ?? 0;
    // Edge items follow the frame's inner curve: the frame radius minus its border and inner padding.
    const edgeItemRadius = Math.max(0, surfaceRadius - presentationRecipe.borderWidth - surfacePadding);
    const lift = presentation.iconEmphasis === "lift"
        ? bottomNavigationRecipe.icon.liftEmphasis
        : null;
    const middleIndex = resolved.items.length / 2 - 1;
    const leadingDiameter = density.itemMinHeight + spacing.xxs * 2 + presentationRecipe.borderWidth * 2;
    const idleColor = resolveColorReference(bottomNavigationRecipe.colors.idle, theme.palette);
    const selectedIconColor = resolveColorReference(tile ? tileRecipe.selectedContent : capsule ? bottomNavigationRecipe.selectionCapsule.content : bottomNavigationRecipe.colors.selectedIcon, theme.palette);
    const selectedLabelColor = resolveColorReference(tile ? tileRecipe.selectedContent : capsule ? bottomNavigationRecipe.selectionCapsule.content : bottomNavigationRecipe.colors.selectedLabel, theme.palette);
    const pressedBackground = resolveColorReference(bottomNavigationRecipe.states.pressedBackground, theme.palette);
    const surfaceBackground = resolveColorReference(raised ? raisedRecipe.background : tile ? (presentation.tone === "neutral" ? tileRecipe.neutralBackground : tileRecipe.background) : presentationRecipe.background, theme.palette);
    const surfaceBorder = resolveColorReference(raised ? raisedRecipe.border : presentationRecipe.border, theme.palette);
    const selectedDepthColor = raised
        ? resolveColorReference(raisedRecipe.selectedDepthColor, theme.palette)
        : undefined;
    const badgeMetrics = counterBadgeRecipe.sizes[bottomNavigationRecipe.badge.size];
    const badgeTone = counterBadgeRecipe.tones.danger;
    const badgeVariant = counterBadgeRecipe.variants[bottomNavigationRecipe.badge.variant];
    const [focusedKey, setFocusedKey] = useState(null);
    const destinationRefs = useRef(new Map());
    const keyboardFocusKey = resolved.items.some(item => item.id === focusedKey && !item.disabled)
        ? focusedKey : resolved.selectedKey ?? resolved.items.find(item => !item.disabled)?.id;
    const iconSize = presentation.iconSize === "standard"
        ? glyph[density.icon]
        : bottomNavigationRecipe.iconSizes[presentation.iconSize];
    const prominentRecipe = bottomNavigationRecipe.prominentDestination;
    // Lifting by (diameter - indicator height) keeps the prominent label on the other labels' line; an app-icon
    // slot taller than the indicator minimum raises that height.
    const prominentLift = prominentRecipe.diameter - Math.max(bottomNavigationRecipe.indicator.minHeight, iconSize);
    // The lifted circle extends beyond the bar: overlays report it, while inline bars reserve it in flow.
    const prominentOverflow = resolved.items.some((item) => item.prominent)
        ? Math.max(0, prominentLift - density.padding - presentationRecipe.outerPaddingTop)
        : 0;
    const prominentShadow = theme.designProfile?.tokens.shadow.floating ?? prominentRecipe.shadow;
    const hiddenForKeyboard = presentation.keyboardBehavior === "hide" && keyboardVisible;
    const overlay = placement === "overlay";
    const reportInset = useContext(BottomNavigationInsetReporterContext);
    const [measuredHeight, setMeasuredHeight] = useState(0);
    useEffect(() => {
        if (!reportInset || !overlay)
            return;
        reportInset(hiddenForKeyboard || measuredHeight === 0 ? 0 : measuredHeight + prominentOverflow);
        return () => reportInset(0);
    }, [reportInset, overlay, hiddenForKeyboard, measuredHeight, prominentOverflow]);
    if (hiddenForKeyboard)
        return null;
    return (_jsx(View, { pointerEvents: overlay ? "box-none" : undefined, onLayout: overlay ? (event) => setMeasuredHeight(event.nativeEvent.layout.height) : undefined, style: [
            {
                ...(overlay ? { bottom: 0, left: 0, position: "absolute", right: 0 } : {}),
                backgroundColor: presentation.presentation === "bar" ? surfaceBackground : "transparent",
                direction: presentation.direction,
                paddingBottom: safeAreaBottom + bottomNavigationRecipe.safeArea.minimumBottomPadding,
                paddingHorizontal: presentationRecipe.outerPaddingHorizontal,
                // Reserve the circle inside the painted box: margin exposed the scene as a strip below the footer.
                paddingTop: presentationRecipe.outerPaddingTop + (overlay ? 0 : prominentOverflow),
                width: "100%",
            },
            layoutStyle,
        ], children: _jsxs(View, { style: [
                {
                    alignSelf: "center",
                    flexDirection: capsule ? "row" : "column",
                    alignItems: capsule ? "center" : undefined,
                    gap: capsule ? spacing.xs : 0,
                    backgroundColor: capsule ? "transparent" : surfaceBackground,
                    borderColor: surfaceBorder,
                    borderRadius: surfaceRadius,
                    // RN's per-edge zero overrides borderWidth and erased floating's all-edge frame.
                    // Capsule's own list paints its border; bar/floating keep the recipe top edge here.
                    borderTopWidth: capsule ? 0 : presentationRecipe.borderWidth,
                    borderWidth: presentation.presentation === "floating" ? presentationRecipe.borderWidth : 0,
                    // Per-edge width after borderWidth: only the lower edge thickens into the plank side.
                    ...(raised ? { borderBottomWidth: raisedRecipe.depth } : {}),
                    ...(surfaceShadow ? resolveNativeShadowElevation(surfaceShadow, theme.designProfile !== undefined, 8) : { elevation: 0 }),
                    maxWidth: presentationRecipe.maxWidth ?? undefined,
                    position: "relative",
                    shadowColor: surfaceShadow?.color,
                    shadowOffset: surfaceShadow
                        ? { width: 0, height: surfaceShadow.offsetY }
                        : undefined,
                    shadowOpacity: surfaceShadow?.opacity,
                    shadowRadius: surfaceShadow?.radius,
                    width: "100%",
                },
            ], children: [hasLeadingAction ? (_jsx(View, { testID: "hjm-bottom-navigation-leading-action", style: {
                        alignItems: "center",
                        backgroundColor: surfaceBackground,
                        borderColor: surfaceBorder,
                        borderRadius: theme.tokens.radius[bottomNavigationRecipe.leadingAction.radius],
                        borderWidth: presentationRecipe.borderWidth,
                        flexShrink: 0,
                        // Same height as the capsule list: destination min height + its xxs inner padding + its hairline.
                        height: leadingDiameter,
                        justifyContent: "center",
                        width: leadingDiameter,
                        ...(surfaceShadow ? resolveNativeShadowElevation(surfaceShadow, theme.designProfile !== undefined, 8) : { elevation: 0 }),
                        shadowColor: surfaceShadow?.color,
                        shadowOffset: surfaceShadow ? { width: 0, height: surfaceShadow.offsetY } : undefined,
                        shadowOpacity: surfaceShadow?.opacity,
                        shadowRadius: surfaceShadow?.radius,
                    }, children: leadingAction })) : null, _jsx(View, { accessibilityLabel: resolved.accessibilityLabel, accessibilityRole: "tablist", style: [
                        {
                            alignItems: capsule ? "stretch" : "flex-start",
                            direction: presentation.direction,
                            flexDirection: "row",
                            width: capsule ? undefined : "100%",
                            maxWidth: presentationRecipe.contentMaxWidth ?? undefined,
                            alignSelf: capsule ? undefined : "center",
                            flex: capsule ? 1 : undefined,
                            minWidth: 0,
                            padding: tile ? tileRecipe.padding : capsule ? spacing.xxs : surfacePadding,
                            gap: tile ? tileRecipe.gap : 0,
                            backgroundColor: capsule ? surfaceBackground : undefined,
                            borderRadius: capsule ? radius.full : undefined,
                            borderWidth: capsule ? presentationRecipe.borderWidth : 0,
                            borderColor: surfaceBorder,
                        },
                    ], children: resolved.items.map((item, index) => {
                        const selected = item.id === resolved.selectedKey;
                        const focused = focusedKey === item.id;
                        const sourceBadge = descriptor.items[index]?.badge;
                        return (_jsxs(Fragment, { children: [inlinePrimaryAction && index === inlineActionIndex ? (_jsx(View, { style: { alignItems: "center", alignSelf: "center", flexShrink: 0, justifyContent: "center", paddingHorizontal: spacing.xxs }, children: inlinePrimaryAction }, "hjm-inline-primary-action")) : null, _jsxs(Pressable, { 
                                    // React Native maps `tab` to UIAccessibilityTraitNone on iOS
                                    // (RCTViewManager.m), so `accessibilityRole` alone leaves the
                                    // item with no trait: VoiceOver reads the name and never says
                                    // it can be activated. Same branch `Tabs` above already uses.
                                    role: Platform.OS === "ios" ? "button" : "tab", accessibilityLabel: item.resolvedAccessibilityLabel, accessibilityRole: "tab", accessibilityState: { disabled: item.disabled, selected }, ref: node => { if (node)
                                        destinationRefs.current.set(item.id, node);
                                    else
                                        destinationRefs.current.delete(item.id); }, ...webOnly(webTabProps({ selected, disabled: item.disabled, controls: undefined,
                                        focused: keyboardFocusKey === item.id, orientation: "horizontal", direction: presentation.direction,
                                        onActivate: () => {
                                            const activation = resolveBottomNavigationActivation(descriptor, item.id);
                                            if (activation)
                                                onActivate(activation);
                                        },
                                        onMoveFocus: intent => {
                                            const target = getTabNavigationTarget(resolved.items, item.id, intent, tabsBehaviorDefaults.loop);
                                            if (target === undefined)
                                                return;
                                            setFocusedKey(target);
                                            queueMicrotask(() => destinationRefs.current.get(target)?.focus?.());
                                        },
                                    })), disabled: item.disabled, onBlur: () => {
                                        setFocusedKey((current) => current === item.id ? null : current);
                                    }, onFocus: () => setFocusedKey(item.id), onLongPress: onLongActivate
                                        ? () => {
                                            const activation = resolveBottomNavigationActivation(descriptor, item.id);
                                            if (activation)
                                                onLongActivate(activation);
                                        }
                                        : undefined, onPress: () => {
                                        const activation = resolveBottomNavigationActivation(descriptor, item.id);
                                        if (activation)
                                            onActivate(activation);
                                    }, testID: getItemTestID?.(item), style: ({ pressed }) => [
                                        minimumTargetStyle,
                                        {
                                            alignItems: "center",
                                            backgroundColor: tile && selected
                                                ? resolveColorReference(tileRecipe.selectedBackground, theme.palette)
                                                : pressed ? pressedBackground : capsule && selected ? resolveColorReference(bottomNavigationRecipe.selectionCapsule.background, theme.palette) : "transparent",
                                            borderRadius: tile ? theme.tokens.radius[tileRecipe.radius] : capsule ? radius.full : theme.tokens.radius.lg,
                                            // Every raised tile reserves the edge so selection never shifts icon/label rows.
                                            // The translucent edge composites over the brand fill, darkening it.
                                            ...(raised ? {
                                                borderBottomWidth: raisedRecipe.selectedDepth,
                                                borderBottomColor: selected ? selectedDepthColor : "transparent",
                                            } : {}),
                                            // Floating edge items touch the frame. Their pressed fill must follow its
                                            // inner curve; the smaller generic radius painted over the border in Spint.
                                            // Match corners instead of clipping the whole surface (which clips shadows/focus).
                                            ...(presentation.presentation === "floating" && !tile ? {
                                                ...(index === 0 ? {
                                                    borderTopStartRadius: edgeItemRadius,
                                                    borderBottomStartRadius: edgeItemRadius,
                                                } : {}),
                                                ...(index === resolved.items.length - 1 ? {
                                                    borderTopEndRadius: edgeItemRadius,
                                                    borderBottomEndRadius: edgeItemRadius,
                                                } : {}),
                                            } : {}),
                                            flexDirection: capsule && !expandedLabels ? "row" : "column",
                                            // The selected capsule item widens to fit its label; with labels hidden there is nothing to fit,
                                            // and widening would only move the other tap targets on every selection.
                                            flex: capsule && selected && labelsVisible && !expandedLabels ? 2 : 1,
                                            flexShrink: 1,
                                            gap: density.gap,
                                            // Icon-only items center the indicator instead of leaving an empty label row.
                                            justifyContent: capsule || !labelsVisible ? "center" : "flex-start",
                                            marginEnd: index === middleIndex ? centerGap : 0,
                                            minHeight: density.itemMinHeight,
                                            minWidth: capsule ? 44 : density.itemMinWidth,
                                            opacity: item.disabled
                                                ? bottomNavigationRecipe.states.disabledOpacity
                                                : 1,
                                            outlineColor: focused
                                                ? resolveColorReference(bottomNavigationRecipe.states.focus.color, theme.palette)
                                                : "transparent",
                                            outlineOffset: focused
                                                ? bottomNavigationRecipe.states.focus.offset
                                                : 0,
                                            outlineStyle: focused ? "solid" : undefined,
                                            outlineWidth: focused
                                                ? bottomNavigationRecipe.states.focus.width
                                                : 0,
                                            padding: density.padding,
                                        },
                                    ], children: [_jsxs(View, { accessibilityElementsHidden: true, accessible: false, importantForAccessibility: "no-hide-descendants", style: item.prominent ? {
                                                alignItems: "center",
                                                backgroundColor: resolveColorReference(prominentRecipe.background, theme.palette),
                                                borderRadius: prominentRecipe.diameter / 2,
                                                height: prominentRecipe.diameter,
                                                justifyContent: "center",
                                                marginTop: -prominentLift,
                                                position: "relative",
                                                width: prominentRecipe.diameter,
                                                ...resolveNativeShadowElevation(prominentShadow, theme.designProfile !== undefined, 8),
                                                shadowColor: prominentShadow.color,
                                                shadowOffset: { width: 0, height: prominentShadow.offsetY },
                                                shadowOpacity: prominentShadow.opacity,
                                                shadowRadius: prominentShadow.radius,
                                            } : {
                                                alignItems: "center",
                                                borderRadius: theme.tokens.radius[bottomNavigationRecipe.indicator.radius],
                                                borderWidth: bottomNavigationRecipe.indicator.borderWidth,
                                                justifyContent: "center",
                                                minHeight: bottomNavigationRecipe.indicator.minHeight,
                                                minWidth: bottomNavigationRecipe.indicator.minWidth,
                                                position: "relative",
                                                transform: [
                                                    // `lift` raises the selected icon (and its badge) on top of the shared selected scale.
                                                    ...(lift && selected ? [{ translateY: lift.translateY }] : []),
                                                    {
                                                        scale: selected
                                                            ? bottomNavigationRecipe.icon.selectedEmphasis.scale.selected
                                                            : bottomNavigationRecipe.icon.selectedEmphasis.scale.idle,
                                                    },
                                                ],
                                            }, children: [(() => {
                                                    const icon = renderIcon({
                                                        item,
                                                        name: item.icon.name,
                                                        selected,
                                                        color: item.prominent
                                                            ? resolveColorReference(prominentRecipe.content, theme.palette)
                                                            : selected ? selectedIconColor : idleColor,
                                                        size: item.prominent ? glyph[prominentRecipe.icon] : iconSize,
                                                        strokeWidth: selected
                                                            ? bottomNavigationRecipe.icon.selectedEmphasis.strokeWidth.selected
                                                            : bottomNavigationRecipe.icon.selectedEmphasis.strokeWidth.idle,
                                                    });
                                                    // Lift dims idle artwork only: the counter badge is a sibling and keeps full contrast, and the
                                                    // prominent circle keeps its full brand fill (prominentDestination).
                                                    return lift && !item.prominent && !selected
                                                        ? _jsx(View, { style: { opacity: lift.idleOpacity }, children: icon })
                                                        : icon;
                                                })(), item.badge && sourceBadge ? (_jsx(View, { accessibilityElementsHidden: true, accessible: false, importantForAccessibility: "no-hide-descendants", style: {
                                                        end: (item.badge.dot ? bottomNavigationRecipe.badge.dotAnchor : bottomNavigationRecipe.badge.anchor).inlineEnd,
                                                        position: "absolute",
                                                        top: (item.badge.dot ? bottomNavigationRecipe.badge.dotAnchor : bottomNavigationRecipe.badge.anchor).blockStart,
                                                    }, children: renderBadge ? renderBadge({
                                                        item,
                                                        badge: item.badge,
                                                        count: sourceBadge.count,
                                                        ...(sourceBadge.max === undefined ? {} : { max: sourceBadge.max }),
                                                        selected,
                                                    }) : item.badge.dot ? (
                                                    // Same mark as CounterBadge `dot`: dotSize outer edge with the floating ring drawn inside it.
                                                    _jsx(View, { testID: "hjm-bottom-navigation-badge-dot", style: {
                                                            backgroundColor: resolveColorReference(badgeTone.background, theme.palette),
                                                            borderColor: badgeVariant.border
                                                                ? resolveColorReference(badgeVariant.border, theme.palette)
                                                                : "transparent",
                                                            borderRadius: radius.full,
                                                            borderWidth: badgeVariant.borderWidth,
                                                            height: counterBadgeRecipe.dotSize,
                                                            width: counterBadgeRecipe.dotSize,
                                                        } })) : (_jsx(View, { style: {
                                                            alignItems: "center",
                                                            backgroundColor: resolveColorReference(badgeTone.background, theme.palette),
                                                            borderColor: badgeVariant.border
                                                                ? resolveColorReference(badgeVariant.border, theme.palette)
                                                                : "transparent",
                                                            borderRadius: theme.tokens.radius[counterBadgeRecipe.radius],
                                                            borderWidth: badgeVariant.borderWidth,
                                                            justifyContent: "center",
                                                            minHeight: badgeMetrics.height,
                                                            minWidth: badgeMetrics.minWidth,
                                                            paddingHorizontal: badgeMetrics.paddingHorizontal,
                                                        }, children: _jsx(Text, { accessible: false, align: "center", style: {
                                                                color: resolveColorReference(badgeTone.content, theme.palette),
                                                                fontWeight: counterBadgeRecipe.fontWeight,
                                                            }, variant: badgeMetrics.textVariant, children: item.badge.visibleLabel }) })) })) : null] }), labelsVisible && (!capsule || expandedLabels || selected) && _jsx(HjmNativeProvider, { textScale: labelTextScale, children: _jsx(Text, { align: "center", allowFontScaling: bottomNavigationRecipe.largeText.allowFontScaling, maxFontSizeMultiplier: bottomNavigationRecipe.largeText.maxFontSizeMultiplier, style: {
                                                    color: selected ? selectedLabelColor : idleColor,
                                                    flexShrink: 1,
                                                    fontWeight: selected
                                                        ? bottomNavigationRecipe.label.selectedFontWeight
                                                        : bottomNavigationRecipe.label.fontWeight,
                                                    minWidth: 0,
                                                }, variant: density.label, children: item.label }) })] }, item.id)] }, item.id));
                    }) }), primaryAction && !inlinePrimaryAction ? (_jsx(View, { pointerEvents: "box-none", style: [
                        {
                            alignItems: "center",
                            bottom: 0,
                            justifyContent: "center",
                            left: 0,
                            position: "absolute",
                            right: 0,
                            top: 0,
                        },
                        // Keep creation outside route destinations; absolute center placement overlaps capsule labels.
                        capsule ? { position: "relative", left: undefined, right: undefined, top: undefined, bottom: undefined, flexShrink: 0 } : undefined,
                    ], children: primaryAction })) : null] }) }));
}
/** Recipe-owned icon-over-micro-label action for Native screen chrome. */
export function TopBarAction(props) {
    const { label, accessibilityLabel, accessibilityState, children, disabled = false, labelVisibility = "visible", layoutStyle, ...intentAndHostProps } = props;
    assertNoRemovedStyleProps("TopBarAction", props, ["style", "labelStyle"]);
    if (!label.trim())
        throw new TypeError("TopBarAction label must not be empty");
    const resolvedAccessibilityLabel = accessibilityLabel ?? label;
    if (!resolvedAccessibilityLabel.trim()) {
        throw new TypeError("TopBarAction accessibilityLabel must not be empty");
    }
    if (children === undefined || children === null || children === false) {
        throw new TypeError("TopBarAction requires icon or visual children");
    }
    const theme = useHjmNativeTheme();
    const intent = props.intent ?? "button";
    const hostProps = intent === "link"
        ? (() => {
            const { intent: _intent, destination: _destination, onNavigate: _onNavigate, renderLink: _renderLink, ...rest } = intentAndHostProps;
            return rest;
        })()
        : (() => {
            const { intent: _intent, onPress: _onPress, renderAction: _renderAction, ...rest } = intentAndHostProps;
            return rest;
        })();
    const handlePress = (event) => {
        if (disabled)
            return;
        if (props.intent === "link") {
            void props.onNavigate?.(props.destination);
        }
        else {
            props.onPress(event);
        }
    };
    const controlProps = {
        ...hostProps,
        hitSlop: topBarRecipe.action.hitSlop,
        accessible: true,
        accessibilityLabel: resolvedAccessibilityLabel,
        accessibilityRole: intent,
        accessibilityState: { ...accessibilityState, disabled },
        children: (_jsxs(_Fragment, { children: [_jsx(View, { accessibilityElementsHidden: true, accessible: false, importantForAccessibility: "no-hide-descendants", pointerEvents: "none", children: children }), labelVisibility === "visible" ? (_jsx(Text, { accessible: false, style: [
                        {
                            color: resolveColorReference(topBarRecipe.actionLabel.color, theme.palette),
                            fontWeight: topBarRecipe.actionLabel.fontWeight,
                        },
                    ], variant: topBarRecipe.actionLabel.textVariant, children: label })) : null] })),
        disabled,
        onPress: handlePress,
        role: intent,
        style: ({ pressed }) => [
            {
                alignItems: "center",
                direction: theme.environment.direction,
                gap: topBarRecipe.action.gap,
                justifyContent: "center",
                minHeight: topBarRecipe.action.minHeight,
                minWidth: topBarRecipe.action.minWidth,
                opacity: disabled
                    ? topBarRecipe.action.disabledOpacity
                    : pressed
                        ? topBarRecipe.action.pressedOpacity
                        : 1,
                paddingHorizontal: topBarRecipe.action.paddingHorizontal,
            },
            layoutStyle,
        ],
    };
    if (props.intent === "link") {
        if (!props.renderLink && !props.onNavigate) {
            throw new TypeError("TopBarAction link intent requires renderLink or onNavigate");
        }
        const linkProps = { ...controlProps, destination: props.destination };
        return props.renderLink?.(linkProps) ?? _jsx(Pressable, { ...controlProps });
    }
    return props.renderAction?.(controlProps) ?? _jsx(Pressable, { ...controlProps });
}
/**
 * Grouped trailing tools in one pill with dividers ("more | close"), for `TopBar actions`. Each tool is its own
 * named button; the dividers are decoration hidden from assistive tech.
 */
export function TopBarActionGroup(props) {
    const { actions, accessibilityLabel, layoutStyle } = props;
    assertNoRemovedStyleProps("TopBarActionGroup", props, ["style"]);
    validateTopBarActionGroup(actions);
    if (accessibilityLabel !== undefined && !accessibilityLabel.trim()) {
        throw new TypeError("TopBarActionGroup accessibilityLabel must not be empty");
    }
    const theme = useHjmNativeTheme();
    const recipe = topBarRecipe.actionGroup;
    const content = resolveColorReference(recipe.content, theme.palette);
    const dividerColor = resolveColorReference(recipe.divider.color, theme.palette);
    const pressedBackground = resolveColorReference(recipe.pressedBackground, theme.palette);
    return (_jsx(View, { role: "group", accessibilityLabel: accessibilityLabel, style: [
            {
                alignItems: "center",
                backgroundColor: resolveColorReference(recipe.background, theme.palette),
                borderColor: resolveColorReference(recipe.border, theme.palette),
                borderRadius: theme.tokens.radius[recipe.radius],
                borderWidth: recipe.borderWidth,
                direction: theme.environment.direction,
                flexDirection: "row",
                height: recipe.height,
                overflow: "hidden",
                paddingHorizontal: recipe.paddingHorizontal,
            },
            layoutStyle,
        ], children: actions.map((action, index) => {
            const disabled = action.disabled === true;
            return (_jsxs(Fragment, { children: [index > 0 ? (_jsx(View, { accessibilityElementsHidden: true, accessible: false, importantForAccessibility: "no-hide-descendants", pointerEvents: "none", style: { backgroundColor: dividerColor, height: recipe.divider.height, width: recipe.divider.width } })) : null, _jsx(Pressable, { accessible: true, accessibilityLabel: action.accessibilityLabel, accessibilityRole: "button", accessibilityState: { disabled }, disabled: disabled, hitSlop: { top: recipe.hitSlop, bottom: recipe.hitSlop }, onPress: () => { if (!disabled)
                            action.onPress(); }, role: "button", testID: action.testID, style: ({ pressed }) => ({
                            alignItems: "center",
                            alignSelf: "stretch",
                            backgroundColor: pressed && !disabled ? pressedBackground : "transparent",
                            borderRadius: theme.tokens.radius[recipe.radius],
                            justifyContent: "center",
                            minWidth: recipe.segmentMinWidth,
                            opacity: disabled ? recipe.disabledOpacity : 1,
                        }), children: _jsx(View, { accessibilityElementsHidden: true, accessible: false, importantForAccessibility: "no-hide-descendants", pointerEvents: "none", children: action.renderIcon({ color: content, size: glyph[recipe.glyph], strokeWidth: recipe.iconStrokeWidth, disabled }) }) })] }, action.id));
        }) }));
}
/** Native screen top bar with logical action slots and large-text reflow. */
export function TopBar({ title, titleContent: customTitleContent, subtitle, titleLeading, onTitlePress, titleAccessibilityLabel, titleAccessibilityHint, exit, leading: leadingSlot, trailing, actions, centered = topBarRecipe.defaults.centered, safeAreaTop = 0, surface = "default", layoutStyle, ...removedProps }) {
    assertNoRemovedStyleProps("TopBar", removedProps, ["style", "leadingStyle", "titleStyle", "trailingStyle"]);
    if (exit)
        validateScreenExit(exit, leadingSlot !== undefined);
    const leading = exit ? _jsx(ScreenExitButton, { ...exit }) : leadingSlot;
    if (customTitleContent !== undefined && (title !== undefined || subtitle !== undefined || titleLeading !== undefined || onTitlePress !== undefined || titleAccessibilityLabel !== undefined || titleAccessibilityHint !== undefined)) {
        throw new TypeError("TopBar titleContent is exclusive with title affordances");
    }
    if (subtitle !== undefined && !subtitle.trim())
        throw new TypeError("TopBar subtitle must not be empty");
    if (!Number.isFinite(safeAreaTop) || safeAreaTop < 0) {
        throw new RangeError("TopBar safeAreaTop must be non-negative");
    }
    if (title !== undefined && !title.trim()) {
        throw new TypeError("TopBar title must be omitted or contain non-whitespace copy");
    }
    if (titleAccessibilityLabel !== undefined && !titleAccessibilityLabel.trim()) {
        throw new TypeError("TopBar titleAccessibilityLabel must not be empty");
    }
    const hasLeading = leading !== undefined && leading !== null && leading !== false;
    const hasTrailing = trailing !== undefined && trailing !== null && trailing !== false;
    const hasActions = actions !== undefined && actions !== null && actions !== false;
    if (hasTrailing && hasActions) {
        throw new TypeError("TopBar accepts either trailing or actions, not both");
    }
    const trailingContent = hasTrailing ? trailing : actions;
    const hasTrailingContent = hasTrailing || hasActions;
    const hasTitle = title !== undefined || customTitleContent !== undefined;
    const resolvedTitle = title ?? "";
    if (!hasTitle && (subtitle !== undefined ||
        titleLeading !== undefined ||
        onTitlePress !== undefined ||
        titleAccessibilityLabel !== undefined ||
        titleAccessibilityHint !== undefined)) {
        throw new TypeError("TopBar title affordance props require a title");
    }
    if (titleAccessibilityHint !== undefined && onTitlePress === undefined) {
        throw new TypeError("TopBar titleAccessibilityHint requires onTitlePress");
    }
    const renderCompactLeadingSlot = hasLeading || (hasTitle && centered);
    const renderCompactTrailingSlot = hasTrailingContent || (hasTitle && centered);
    const theme = useHjmNativeTheme();
    const largeText = theme.environment.textScale >= topBarRecipe.largeTextThreshold;
    const resolvedTitleStyle = [
        {
            color: resolveColorReference(topBarRecipe.title.color, theme.palette),
            fontWeight: topBarRecipe.title.fontWeight,
        },
    ];
    const renderTitle = (containerStyle, numberOfLines) => {
        // Match Web: a clickable title is a UI button; a static heading keeps display.
        const titleContent = (_jsxs(_Fragment, { children: [titleLeading !== undefined && titleLeading !== null && titleLeading !== false ? (_jsx(View, { accessibilityElementsHidden: true, accessible: false, importantForAccessibility: "no-hide-descendants", pointerEvents: "none", children: titleLeading })) : null, _jsx(View, { style: { flexShrink: 1, minWidth: 0 }, children: _jsx(Text, { fontRole: onTitlePress ? "ui" : "display", ...(onTitlePress
                            ? { accessible: false }
                            : {
                                accessibilityLabel: titleAccessibilityLabel,
                                accessibilityRole: "header",
                            }), numberOfLines: numberOfLines, style: [{ flexShrink: 1, minWidth: 0 }, resolvedTitleStyle], variant: topBarRecipe.title.textVariant, children: resolvedTitle }) })] }));
        const commonStyle = [
            containerStyle,
            {
                alignItems: "center",
                direction: theme.environment.direction,
                flexDirection: "row",
                gap: topBarRecipe.titleAction.gap,
                justifyContent: centered ? "center" : "flex-start",
                minHeight: topBarRecipe.titleAction.minHeight,
                minWidth: topBarRecipe.titleAction.minWidth,
            },
        ];
        if (customTitleContent !== undefined)
            return _jsx(View, { accessible: false, style: commonStyle, children: customTitleContent });
        if (onTitlePress) {
            return (_jsx(Pressable, { accessible: true, accessibilityHint: titleAccessibilityHint, accessibilityLabel: titleAccessibilityLabel ?? resolvedTitle, accessibilityRole: "button", onPress: onTitlePress, style: ({ pressed }) => [
                    commonStyle,
                    { opacity: pressed ? topBarRecipe.titleAction.pressedOpacity : 1 },
                ], children: titleContent }));
        }
        return (_jsx(View, { accessible: false, style: commonStyle, children: titleContent }));
    };
    return (_jsx(View, { accessibilityRole: "toolbar", style: [
            {
                alignItems: largeText ? "stretch" : "center",
                backgroundColor: surface === "transparent" ? "transparent" : resolveColorReference(topBarRecipe.background, theme.palette),
                direction: theme.environment.direction,
                flexDirection: largeText ? "column" : "row",
                gap: topBarRecipe.gap,
                minHeight: topBarRecipe.minHeight + safeAreaTop,
                paddingHorizontal: topBarRecipe.paddingHorizontal,
                paddingTop: safeAreaTop,
            },
            layoutStyle,
        ], children: largeText ? (
        // These branches have different host hierarchies. Reusing the full-width
        // large row as a compact side slot left Fabric's layout stale after an OS
        // text-size reset; replace that subtree instead of overriding it in apps.
        _jsxs(Fragment, { children: [hasLeading || hasTitle ? (_jsxs(View, { style: {
                        alignItems: "center",
                        direction: theme.environment.direction,
                        flexDirection: "row",
                        gap: topBarRecipe.gap,
                        width: "100%",
                    }, children: [hasLeading ? (_jsx(View, { style: [
                                {
                                    alignItems: "flex-start",
                                    direction: theme.environment.direction,
                                    flexDirection: "row",
                                    minWidth: topBarRecipe.sideMinWidth,
                                },
                            ], children: leading })) : null, hasTitle ? (renderTitle({ flex: 1, flexShrink: 1, minWidth: 0 })) : null, hasTitle && centered && hasLeading ? (_jsx(View, { accessibilityElementsHidden: true, accessible: false, importantForAccessibility: "no-hide-descendants", pointerEvents: "none", style: { minWidth: topBarRecipe.sideMinWidth } })) : null] })) : null, hasTrailingContent ? (_jsx(View, { style: [
                        {
                            direction: theme.environment.direction,
                            flexDirection: "row",
                            flexWrap: "wrap",
                            gap: topBarRecipe.gap,
                            justifyContent: "flex-end",
                            minWidth: topBarRecipe.sideMinWidth,
                            width: "100%",
                        },
                    ], children: trailingContent })) : null] }, "large-text")) : (_jsxs(Fragment, { children: [renderCompactLeadingSlot ? (_jsx(View, { style: [
                        {
                            alignItems: "center",
                            direction: theme.environment.direction,
                            flex: hasTitle ? 1 : undefined,
                            flexDirection: "row",
                            justifyContent: "flex-start",
                            minWidth: topBarRecipe.sideMinWidth,
                        },
                    ], children: hasLeading ? leading : null })) : null, hasTitle ? (
                // Keep long route titles readable; the screen-chrome contract promises wrapping, while a one-line cap silently hid the rest.
                renderTitle({ flex: 2, flexShrink: 1, minWidth: 0 })) : null, renderCompactTrailingSlot ? (_jsx(View, { style: [
                        {
                            alignItems: "center",
                            direction: theme.environment.direction,
                            // A centred title needs equal side shares to sit on the bar's centre. A start-aligned title does not,
                            // and `flex: 1` (basis 0) sized this slot from its share alone: Yoga has no CSS `min-width: auto`, so
                            // tools wider than a third of the bar (Utilverse 44pt button + two-tool capsule, 2026-12-08) spilled
                            // over the title. Basis auto gives the tools their content width (as Web's `auto` column does) and the
                            // title takes the rest; shrink 1 still wraps tools that exceed the whole bar.
                            ...(hasTitle ? (centered ? { flex: 1 } : { flexShrink: 1 }) : {}),
                            flexDirection: "row",
                            flexWrap: "wrap",
                            gap: topBarRecipe.gap,
                            justifyContent: "flex-end",
                            marginStart: hasTitle ? undefined : "auto",
                            minWidth: topBarRecipe.sideMinWidth,
                        },
                    ], children: hasTrailingContent ? trailingContent : null })) : null] }, "compact")) }));
}
function useMenuAfterDismiss(visible) {
    const visibleRef = useRef(visible);
    visibleRef.current = visible;
    const mountedRef = useRef(true);
    const generationRef = useRef(0);
    const shownRef = useRef(false);
    const previousVisibleRef = useRef(visible);
    const pendingRef = useRef(null);
    const taskRef = useRef(null);
    const complete = useCallback(() => {
        if (!mountedRef.current || visibleRef.current)
            return;
        taskRef.current?.cancel();
        taskRef.current = null;
        shownRef.current = false;
        const pending = pendingRef.current;
        pendingRef.current = null;
        if (pending)
            void pending();
    }, []);
    useLayoutEffect(() => {
        const wasVisible = previousVisibleRef.current;
        previousVisibleRef.current = visible;
        if (!wasVisible && visible) {
            // Reopening invalidates the previous selection; its late teardown must not run under the new menu.
            generationRef.current += 1;
            taskRef.current?.cancel();
            taskRef.current = null;
            pendingRef.current = null;
            shownRef.current = false;
        }
        if (!wasVisible || visible || shouldAwaitNativeModalDismiss(shownRef.current))
            return;
        taskRef.current?.cancel();
        const generation = generationRef.current;
        taskRef.current = scheduleAfterNativeModalTeardown(() => {
            if (generation === generationRef.current)
                complete();
        });
    }, [complete, visible]);
    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
            generationRef.current += 1;
            pendingRef.current = null;
            taskRef.current?.cancel();
        };
    }, []);
    return {
        queue(callback) {
            pendingRef.current = callback;
        },
        onDismiss: complete,
        onShow() {
            shownRef.current = true;
        },
    };
}
/** Sectioned Native action/selection menu with teardown-safe action callbacks. */
export function Menu({ triggerLabel, title = "", description, dismissPlacement = "footer", presentation = "grouped", items, sections, source: sourceProp, selection = { mode: "none" }, onAction, onActionAfterDismiss, onSelectionAfterDismiss, open, defaultOpen = false, onOpenChange, onDismiss, disabled = false, readOnly = false, busy = false, readOnlyLabel, asyncState = { status: "idle" }, onRetry, retryLabel, density: suppliedDensity, renderLeading, renderTrailing, dismissLabel, trigger, renderTrigger, layoutStyle, ...modalProps }) {
    assertNoRemovedStyleProps("Menu", modalProps, ["style"]);
    const providedSources = [sourceProp, items, sections].filter((candidate) => candidate !== undefined).length;
    if (providedSources !== 1) {
        throw new TypeError("Menu requires exactly one of source, items, or sections");
    }
    const source = sourceProp ?? (sections
        ? { sections }
        : {
            items: (items ?? []).map((item) => ({
                id: item.id,
                label: item.label,
                textValue: item.textValue ?? item.label,
                ...(item.description === undefined ? {} : { description: item.description }),
                ...(item.shortcut === undefined ? {} : { shortcut: item.shortcut }),
                ...(item.tone === undefined
                    ? {}
                    : { tone: item.tone === "danger" ? "danger" : "neutral" }),
                ...(item.disabled === undefined ? {} : { disabled: item.disabled }),
            })),
        });
    validateCollection(source);
    const collectionItems = flattenCollectionItems(source);
    if (collectionItems.length === 0 && asyncState.status === "idle") {
        throw new Error("Menu requires an item or a non-idle asyncState");
    }
    const theme = useHjmNativeTheme();
    const density = suppliedDensity ?? resolveDensityDefault(theme.environment.density, { comfortable: menuRecipe.defaults.density, compact: "compact" });
    const { colors, environment } = theme;
    const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
    const visible = open ?? uncontrolledOpen;
    const [uncontrolledSingle, setUncontrolledSingle] = useState(selection.mode === "single" ? selection.defaultSelectedKey ?? null : null);
    const [uncontrolledMultiple, setUncontrolledMultiple] = useState(selection.mode === "multiple"
        ? selection.defaultSelectedKeys ?? new Set()
        : new Set());
    const selectedSingle = selection.mode === "single"
        ? selection.selectedKey ?? uncontrolledSingle
        : null;
    const selectedMultiple = selection.mode === "multiple"
        ? selection.selectedKeys ?? uncontrolledMultiple
        : new Set();
    for (const key of selection.mode === "multiple"
        ? selectedMultiple
        : selectedSingle === null ? [] : [selectedSingle]) {
        if (!collectionItems.some((item) => item.id === key)) {
            throw new RangeError(`Menu selection must identify an item: ${key}`);
        }
    }
    const triggerRef = useRef(null);
    const itemRefs = useRef(new Map());
    const modalDismiss = useMenuAfterDismiss(visible);
    const densityContract = menuRecipe.density[density];
    const presentationRecipe = menuRecipe.presentations[presentation];
    // A region's insets inside an OverlayRegion, the window's otherwise: the menu root is the overlay layer.
    const insets = useOverlaySafeAreaInsets();
    const window = useWindowDimensions();
    const rootRef = useRef(null);
    const [rootBounds, setRootBounds] = useState({ x: 0, y: 0, width: window.width, height: window.height });
    const [anchor, setAnchor] = useState(null);
    const [menuHeight, setMenuHeight] = useState(0);
    const [headingHeight, setHeadingHeight] = useState(0);
    const measureAnchor = useCallback(() => {
        if (!visible || presentation !== "anchored")
            return;
        rootRef.current?.measureInWindow((rootX, rootY, width, height) => {
            triggerRef.current?.measureInWindow((x, y, triggerWidth, triggerHeight) => {
                setRootBounds({ x: rootX, y: rootY, width, height });
                setAnchor({ x: x - rootX, y: y - rootY, width: triggerWidth, height: triggerHeight });
            });
        });
    }, [visible, presentation]);
    useEffect(() => {
        if (!visible) {
            setAnchor(null);
            setMenuHeight(0);
            return;
        }
        measureAnchor();
    }, [measureAnchor, visible, window.width, window.height]);
    const anchorPosition = anchor ? resolveNativeMenuPosition(anchor, {
        width: rootBounds.width, height: rootBounds.height,
        top: Math.max(0, (insets.top ?? 0) - rootBounds.y), bottom: (insets.bottom ?? 0),
        left: (insets.left ?? 0), right: (insets.right ?? 0),
    }, menuHeight, environment.direction, presentationRecipe.maxWidth) : null;
    const requestOpen = useCallback((next, reason) => {
        if (next === visible)
            return;
        if (open === undefined)
            setUncontrolledOpen(next);
        onOpenChange?.(next, reason);
    }, [onOpenChange, open, visible]);
    const close = useCallback((reason, after) => {
        modalDismiss.queue(async () => {
            const handle = findNodeHandle(triggerRef.current);
            if (typeof handle === "number")
                AccessibilityInfo.setAccessibilityFocus(handle);
            onDismiss?.(reason);
            await after?.();
        });
        requestOpen(false, reason);
    }, [modalDismiss, onDismiss, requestOpen]);
    useEffect(() => {
        if (visible && (disabled || readOnly))
            close("programmatic");
    }, [close, disabled, readOnly, visible]);
    const focusFirstItem = () => {
        const first = collectionItems.find((item) => !item.disabled) ?? collectionItems[0];
        if (!first)
            return;
        const target = itemRefs.current.get(first.id);
        if (target) {
            const handle = findNodeHandle(target);
            if (typeof handle === "number")
                AccessibilityInfo.setAccessibilityFocus(handle);
        }
    };
    const activate = (item) => {
        if (item.disabled || disabled || readOnly || busy)
            return;
        if (selection.mode === "single") {
            if (selection.selectedKey === undefined)
                setUncontrolledSingle(item.id);
            selection.onSelectionChange?.(item.id);
            close("selection", onSelectionAfterDismiss
                ? () => onSelectionAfterDismiss(item.id)
                : null);
            return;
        }
        if (selection.mode === "multiple") {
            const next = new Set(selectedMultiple);
            if (next.has(item.id))
                next.delete(item.id);
            else
                next.add(item.id);
            if (selection.selectedKeys === undefined)
                setUncontrolledMultiple(next);
            selection.onSelectionChange?.(next);
            return;
        }
        void onAction?.(item.id);
        close("selection", onActionAfterDismiss ? () => onActionAfterDismiss(item.id) : null);
    };
    const renderItem = (item, index) => {
        const selected = selection.mode === "single"
            ? selectedSingle === item.id
            : selection.mode === "multiple"
                ? selectedMultiple.has(item.id)
                : false;
        const itemDisabled = item.disabled === true || disabled || readOnly || busy;
        const contentColor = resolveColorReference(item.tone === "danger" ? menuRecipe.tones.danger : menuRecipe.tones.neutral, theme.palette);
        const leading = renderLeading?.(item, {
            selected,
            disabled: itemDisabled,
            color: resolveColorReference(menuRecipe.leading.color, theme.palette),
            size: glyph[menuRecipe.leading.glyph],
        });
        const trailing = renderTrailing?.(item);
        return (_jsxs(Pressable, { ref: (node) => {
                if (node)
                    itemRefs.current.set(item.id, node);
                else
                    itemRefs.current.delete(item.id);
            }, accessibilityHint: item.description, accessibilityLabel: item.label, accessibilityRole: "menuitem", accessibilityState: {
                disabled: itemDisabled,
                ...(selection.mode === "single" ? { selected } : {}),
                ...(selection.mode === "multiple" ? { checked: selected } : {}),
            }, disabled: itemDisabled, onPress: () => activate(item), 
            // Shared selection treatments (selectionTreatmentContract): a chosen item is the trailing check only, with no
            // fill (2026-12-08, as Web); a press shows the `active` canvas fill.
            style: ({ pressed }) => [
                minimumTargetStyle,
                {
                    alignItems: "center",
                    ...resolveActiveRowStyle(theme.palette, pressed),
                    borderRadius: theme.tokens.radius[densityContract.radius],
                    direction: environment.direction,
                    flexDirection: "row",
                    gap: densityContract.gap,
                    minHeight: density === "compact" ? densityContract.minHeight : presentationRecipe.rowHeight,
                    borderTopWidth: index > 0 ? 1 : 0,
                    borderTopColor: resolveColorReference(menuRecipe.separator, theme.palette),
                    opacity: itemDisabled ? menuRecipe.states.disabledOpacity : 1,
                    paddingHorizontal: densityContract.paddingHorizontal,
                },
            ], children: [leading ? (_jsx(View, { accessibilityElementsHidden: true, accessible: false, importantForAccessibility: "no-hide-descendants", children: leading })) : null, _jsxs(View, { style: { flex: 1, gap: spacing.xxs, minWidth: 0 }, children: [_jsx(Text, { fontRole: "ui", style: { color: contentColor }, variant: densityContract.label.textVariant, children: item.label }), item.description ? _jsx(Text, { tone: "muted", variant: densityContract.description.textVariant, children: item.description }) : null] }), item.shortcut ? _jsx(Text, { accessible: false, tone: "muted", variant: menuRecipe.shortcut.textVariant, children: item.shortcut }) : null, trailing ? _jsx(View, { accessibilityElementsHidden: true, accessible: false, children: trailing }) : null, selection.mode === "none" ? null : (_jsx(ChosenMark, { selected: selected, followsTrailing: Boolean(item.shortcut || trailing), rowGap: densityContract.gap }))] }, item.id));
    };
    const collection = source.sections ? source.sections.map((section) => (_jsxs(View, { accessibilityLabel: section.accessibilityLabel ?? section.label, children: [section.label ? (_jsx(Text, { style: {
                    color: resolveColorReference(menuRecipe.sectionLabel.color, theme.palette),
                    paddingHorizontal: menuRecipe.sectionLabel.paddingHorizontal,
                    paddingVertical: menuRecipe.sectionLabel.paddingVertical,
                }, variant: menuRecipe.sectionLabel.textVariant, children: section.label })) : null, section.items.map(renderItem)] }, section.id))) : collectionItems.map(renderItem);
    const triggerProps = {
        accessibilityState: { busy, disabled: disabled || readOnly || busy, expanded: visible },
        onPress: () => {
            if (!disabled && !readOnly && !busy)
                requestOpen(!visible, "trigger");
        },
    };
    return (_jsxs(View, { style: [layoutStyle], children: [_jsx(View, { ref: triggerRef, collapsable: false, onLayout: measureAnchor, children: renderTrigger ? renderTrigger(triggerProps) : (_jsx(Pressable, { accessibilityHint: readOnly ? readOnlyLabel : undefined, accessibilityLabel: triggerLabel, accessibilityRole: "button", accessibilityState: triggerProps.accessibilityState, disabled: disabled || readOnly || busy, onPress: triggerProps.onPress, style: ({ pressed }) => [
                        minimumTargetStyle,
                        {
                            alignItems: "center",
                            justifyContent: "center",
                            opacity: disabled || busy ? menuRecipe.states.disabledOpacity : pressed ? 0.86 : 1,
                        },
                    ], children: trigger ?? _jsx(Text, { tone: "brand", variant: "label", children: triggerLabel }) })) }), _jsx(OverlayPresenter, { ...modalProps, animationType: "none", onDismiss: modalDismiss.onDismiss, onRequestClose: () => close("escape"), onShow: () => {
                    modalDismiss.onShow();
                    measureAnchor();
                    focusFirstItem();
                }, transparent: true, visible: visible, children: _jsxs(View, { ref: rootRef, collapsable: false, onLayout: measureAnchor, style: { flex: 1, justifyContent: presentation === "bottom" ? "flex-end" : "center",
                        paddingTop: (insets.top ?? 0) + spacing.md, paddingBottom: (insets.bottom ?? 0) + spacing.md,
                        paddingLeft: (insets.left ?? 0) + spacing.md, paddingRight: (insets.right ?? 0) + spacing.md }, children: [_jsx(Pressable, { accessibilityLabel: dismissLabel, accessibilityRole: "button", onPress: () => close("outside"), style: {
                                backgroundColor: backdrop.modal.color, opacity: presentation === "anchored" ? backdrop.modal.opacity / 2 : backdrop.modal.opacity,
                                bottom: 0,
                                left: 0,
                                position: "absolute",
                                right: 0,
                                top: 0,
                            } }), _jsxs(View, { accessibilityLabel: title.trim() || triggerLabel, accessibilityRole: "menu", accessibilityViewIsModal: true, onAccessibilityEscape: () => close("escape"), style: {
                                alignSelf: "center",
                                backgroundColor: presentation === "bottom" && dismissPlacement === "footer" ? "transparent" : colors.bg,
                                borderRadius: theme.tokens.radius.lg,
                                gap: presentationRecipe.gap,
                                maxHeight: "75%",
                                maxWidth: presentationRecipe.maxWidth,
                                padding: dismissPlacement === "header" && presentation !== "anchored" ? spacing.sm : presentationRecipe.padding,
                                width: "100%",
                                ...(presentation === "bottom" ? {} : resolveNativeShadowElevation(theme.designProfile?.tokens.shadow.floating ?? shadow.floating, theme.designProfile !== undefined, 8)),
                                ...(presentation === "anchored" ? {
                                    position: "absolute", opacity: anchorPosition ? 1 : 0,
                                    ...(anchorPosition ? { left: anchorPosition.left, top: anchorPosition.top, width: anchorPosition.width,
                                        maxHeight: anchorPosition.maxHeight } : {}),
                                } : {}),
                            }, children: [dismissPlacement === "header" && presentation !== "anchored" ? (_jsxs(View, { onLayout: event => setHeadingHeight(event.nativeEvent.layout.height), style: { flexDirection: "row", alignItems: "center", gap: spacing.sm, flexShrink: 0 }, children: [_jsxs(View, { style: { flex: 1, minWidth: 0, gap: spacing.xxs }, children: [title.trim() ? _jsx(Text, { variant: "body", emphasis: "strong", accessibilityRole: "header", children: title }) : null, description ? _jsx(Text, { tone: "muted", variant: "label", numberOfLines: 1, children: description }) : null] }), _jsx(IconButton, { label: dismissLabel, onPress: () => close("programmatic"), children: _jsx(LucideGlyph, { icon: X, size: glyph.sm, color: theme.colors.text }) })] })) : title.trim() ? _jsxs(View, { onLayout: event => setHeadingHeight(event.nativeEvent.layout.height), children: [_jsx(Text, { tone: "muted", variant: "label", align: "center", children: title }), description ? _jsx(Text, { tone: "muted", variant: "label", children: description }) : null] }) : null, _jsxs(ScrollView, { onContentSizeChange: (_width, height) => setMenuHeight(height + presentationRecipe.padding * 2 + (title.trim() ? headingHeight + presentationRecipe.gap : 0)), style: { flexGrow: 0, flexShrink: 1, borderRadius: theme.tokens.radius.md,
                                        backgroundColor: presentation === "grouped" ? colors.surface : presentation === "bottom" ? colors.bg : "transparent" }, children: [asyncState.status === "loading" || asyncState.status === "error" || asyncState.status === "empty" ? (_jsxs(View, { style: { gap: spacing.sm, minHeight: densityContract.minHeight }, children: [asyncState.status === "loading" ? _jsx(Spinner, { label: asyncState.message }) : (_jsx(Text, { accessibilityLiveRegion: asyncState.status === "error" ? "assertive" : "polite", accessibilityRole: asyncState.status === "error" ? "alert" : undefined, tone: asyncState.status === "error" ? "danger" : "muted", children: asyncState.message })), asyncState.status === "error" && onRetry ? (_jsx(Button, { onPress: onRetry, tone: "secondary", children: retryLabel ?? dismissLabel })) : null] })) : collection, asyncState.status === "loadingMore" ? _jsx(Spinner, { label: asyncState.message }) : null] }), presentation !== "anchored" && dismissPlacement === "footer" ? _jsx(Button, { onPress: () => close("programmatic"), tone: "secondary", children: dismissLabel }) : null] })] }) })] }));
}
function createNativeLoadMoreControllerFacade() {
    let active = null;
    return {
        request(state, reason) {
            if (!active)
                throw new Error("Cannot use a detached LoadMore controller");
            return active.request(state, reason);
        },
        attach(controller) {
            active = controller;
            return () => {
                if (active === controller)
                    active = null;
            };
        },
    };
}
/** Collection footer that de-duplicates automatic and manual page requests. */
export const LoadMore = forwardRef(function LoadMore({ descriptor, disabled = false, onLoadMore, mode = loadMoreRecipe.defaults.mode, density = loadMoreRecipe.defaults.density, onRequestOutcome, onRequestError, layoutStyle, }, ref) {
    validateLoadMoreDescriptor(descriptor);
    const disabledRef = useRef(disabled);
    disabledRef.current = disabled;
    const stateRef = useRef(descriptor.state);
    const handlerRef = useRef(onLoadMore);
    stateRef.current = descriptor.state;
    handlerRef.current = onLoadMore;
    const [controllerFacade] = useState(createNativeLoadMoreControllerFacade);
    const requestGeneration = useRef(0);
    const requestActive = useRef(false);
    const lastViewportRequest = useRef(null);
    useLayoutEffect(() => {
        const controller = createLoadMoreController({
            mode,
            onLoadMore: (request) => handlerRef.current(request),
        });
        const detach = controllerFacade.attach(controller);
        requestGeneration.current += 1;
        requestActive.current = true;
        lastViewportRequest.current = null;
        return () => {
            requestGeneration.current += 1;
            requestActive.current = false;
            detach();
            controller.dispose();
        };
    }, [controllerFacade, mode]);
    const request = useCallback(async (reason) => {
        // FlatList may have queued onEndReached before the footer was removed.
        if (!requestActive.current || disabledRef.current)
            return "blocked-by-state";
        const generation = requestGeneration.current;
        const state = stateRef.current;
        if (reason === "viewport" && mode === "automatic" && state.status === "ready") {
            const previous = lastViewportRequest.current;
            if (previous?.mode === mode &&
                previous.requestKey === state.requestKey) {
                const outcome = "already-requesting";
                onRequestOutcome?.(outcome, reason);
                return outcome;
            }
        }
        try {
            const outcome = await controllerFacade.request(state, reason);
            if (generation !== requestGeneration.current)
                return outcome;
            // Only a successfully completed viewport request retires its cursor.
            // A blocked next page or a rejection must remain eligible for retry.
            if (outcome === "started" && reason === "viewport" && state.status === "ready") {
                lastViewportRequest.current = { mode, requestKey: state.requestKey };
            }
            onRequestOutcome?.(outcome, reason);
            return outcome;
        }
        catch (error) {
            if (generation === requestGeneration.current)
                onRequestError?.(error, reason);
            // The request was accepted and started; product error state arrives
            // through the controlled descriptor and optional callback. Keep the
            // FlatList imperative bridge rejection-free like the Web observer.
            return "started";
        }
    }, [controllerFacade, mode, onRequestError, onRequestOutcome]);
    useImperativeHandle(ref, () => ({
        onEndReached: () => request("viewport"),
    }), [request]);
    const { state, labels } = descriptor;
    const densityContract = loadMoreRecipe.density[density];
    const theme = useHjmNativeTheme();
    return (_jsx(View, { style: [
            {
                alignItems: "center",
                gap: densityContract.gap,
                paddingVertical: densityContract.paddingVertical,
            },
            layoutStyle,
        ], children: state.status === "ready" ? (_jsx(RecipeButton, { disabled: disabled, onPress: () => {
                void request("manual").catch(() => undefined);
            }, labelStyle: {
                color: resolveColorReference(loadMoreRecipe.trigger.color, theme.palette),
                fontWeight: loadMoreRecipe.trigger.fontWeight,
            }, size: "small", style: {
                borderRadius: theme.tokens.radius[loadMoreRecipe.trigger.radius],
                minHeight: loadMoreRecipe.trigger.minHeight,
                paddingHorizontal: loadMoreRecipe.trigger.paddingHorizontal,
            }, tone: "link", children: labels.loadMore })) : state.status === "loading" ? (_jsx(View, { accessibilityLabel: labels.loading, accessibilityRole: "progressbar", accessibilityState: { busy: true }, accessible: true, style: {
                alignItems: "center",
                flexDirection: "row",
                gap: densityContract.gap,
                justifyContent: "center",
            }, children: _jsx(ActivityIndicator, { color: resolveColorReference(spinnerRecipe.tones[loadMoreRecipe.spinner.tone], theme.palette), size: loadMoreRecipe.spinner.size }) })) : state.status === "error" ? (_jsxs(_Fragment, { children: [_jsx(Text, { accessibilityLiveRegion: "assertive", style: { color: resolveColorReference(loadMoreRecipe.error.color, theme.palette) }, variant: loadMoreRecipe.error.textVariant, children: state.message }), _jsx(RecipeButton, { disabled: disabled, onPress: () => {
                        void request("retry").catch(() => undefined);
                    }, labelStyle: {
                        color: resolveColorReference(loadMoreRecipe.trigger.color, theme.palette),
                        fontWeight: loadMoreRecipe.trigger.fontWeight,
                    }, size: "small", style: {
                        borderRadius: theme.tokens.radius[loadMoreRecipe.trigger.radius],
                        minHeight: loadMoreRecipe.trigger.minHeight,
                        paddingHorizontal: loadMoreRecipe.trigger.paddingHorizontal,
                    }, tone: "link", children: labels.retry })] })) : (_jsx(Text, { accessibilityLiveRegion: "polite", style: { color: resolveColorReference(loadMoreRecipe.end.color, theme.palette) }, variant: loadMoreRecipe.end.textVariant, children: labels.complete })) }));
});
//# sourceMappingURL=navigation.js.map