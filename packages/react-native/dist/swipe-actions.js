import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Animated as CoreAnimated, AppState, Easing as CoreEasing, Pressable, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import Ellipsis from "lucide-react-native/icons/ellipsis";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { easing, glyph, opacity as opacityToken } from "@hjmds/design-contracts/foundations";
import { iconButtonRecipe } from "@hjmds/design-contracts/recipes";
import { resolveSwipeActionsOffset, resolveSwipeActionsRelease, resolveSwipeActionsTileTone, resolveSwipeActionsTileWidths, swipeActionsBehavior, swipeActionsRecipe, swipeActionsReveal, validateActions, } from "@hjmds/design-contracts/components/swipe-actions";
import { IconButton } from "./actions.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { SheetScrollOwnershipContext } from "./internal/sheet-body-scroll.js";
import { useScreenReader } from "./internal/use-screen-reader.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import { useHaptics } from "./internal/haptics.js";
/**
 * SwipeActions (2026-12-08 HJM extension design 2 §2): dragging the row toward its start pulls its end edge in to reveal
 * flat tiles that fill the row height behind it; the row's start stays in place (2026-12-18). Whether it opens is decided from where it is let go (`openRatio`), never the speed; a
 * vertical move first yields to the scroll around it. The row-end more button opens and closes the same tiles without
 * the gesture and is there unless the product asks for `moreButton="assistive"` (WCAG 2.5.7); the actions are also the button's accessibility actions. Nothing runs
 * from the swipe itself: a tile must be pressed.
 */
export function SwipeActions(props) {
    validateActions(props.actions);
    const theme = useHjmNativeTheme();
    const { palette, environment } = theme;
    const reduced = environment.reducedMotion;
    // Where the row cannot be dragged (reduced motion) or a drag cannot be found (a screen reader), the button stays.
    const screenReader = useScreenReader();
    const moreShown = props.moreButton !== "assistive" || reduced || screenReader;
    const rtl = environment.direction === "rtl";
    const sign = rtl ? -1 : 1;
    const active = props.active ?? true;
    const rowSurface = props.rowSurface ?? swipeActionsRecipe.defaults.rowSurface;
    const ownership = useContext(SheetScrollOwnershipContext);
    const open = props.openRowId === props.rowId;
    const pending = useRef(false);
    const generation = useMemo(() => ({}), [props.rowId]);
    const activeGeneration = useRef(generation);
    const latest = useRef(props);
    latest.current = props;
    useLayoutEffect(() => {
        activeGeneration.current = generation;
        pending.current = false;
        const rowId = latest.current.rowId;
        return () => {
            activeGeneration.current = null;
            // The row leaves this view while its own action is pending (the action removed it, or a recycled view took
            // another rowId), so `run` below will ignore the finish: release the list's open row now, only if it still names
            // this row. On removal `latest` holds the last props this row saw; on a rowId change it holds the new render's,
            // which carry the list's current openRowId. Without this an undo restoring the same id drew it open (2026-12-13).
            if (pending.current && latest.current.openRowId === rowId)
                latest.current.onOpenRowChange(null);
        };
    }, [generation]);
    const [rowWidth, setRowWidth] = useState(0);
    const [labelWidths, setLabelWidths] = useState({});
    const measured = props.actions.every(action => labelWidths[action.id] !== undefined);
    const tileWidths = measured && rowWidth > 0 ? resolveSwipeActionsTileWidths(props.actions.map(action => labelWidths[action.id]), rowWidth) : null;
    const panelWidth = tileWidths ? tileWidths.reduce((sum, width) => sum + width, 0) : 0;
    // Offset in LTR terms (open is negative); the row's end edge moves in by `-offset` (rowStyle).
    const offset = useSharedValue(0);
    const start = useSharedValue(0);
    const armed = useSharedValue(0);
    // The side of the threshold last felt. Seeded where the drag starts, so grabbing an open row plays nothing.
    const felt = useSharedValue(0);
    const haptics = useHaptics();
    // Where the last animation was sent, so a controlled `openRowId` echo of a drag release does not retime it.
    const settlingTo = useRef(0);
    const animateTo = useCallback((target) => {
        settlingTo.current = target;
        cancelAnimation(offset);
        if (reduced) {
            offset.value = target;
            return;
        }
        const motion = target === 0 ? swipeActionsBehavior.close : swipeActionsBehavior.open;
        const [x1, y1, x2, y2] = easing[motion.easing];
        offset.value = withTiming(target, { duration: motion.duration, easing: Easing.bezier(x1, y1, x2, y2) });
    }, [offset, reduced]);
    // The controlled open row drives the position: another row opening closes this one; the more button opens it.
    useEffect(() => {
        const target = open && active && panelWidth > 0 ? -panelWidth : 0;
        if (settlingTo.current !== target)
            animateTo(target);
    }, [open, active, panelWidth, animateTo]);
    // A recycled row view (FlashList) keeps component state across rowIds: start closed and clear the in-flight guard
    // so row B never inherits row A's action or position.
    useLayoutEffect(() => {
        pending.current = false;
        cancelAnimation(offset);
        offset.value = 0;
        settlingTo.current = 0;
    }, [props.rowId, offset]);
    useEffect(() => {
        if (active || !open)
            return;
        latest.current.onOpenRowChange(null);
    }, [active, open]);
    useEffect(() => {
        const subscription = AppState.addEventListener("change", state => {
            if (state === "active")
                return;
            animateTo(0);
            if (latest.current.openRowId === latest.current.rowId)
                latest.current.onOpenRowChange(null);
        });
        return () => subscription.remove();
    }, [animateTo]);
    useEffect(() => () => cancelAnimation(offset), [offset]);
    const panelWidthRef = useRef(panelWidth);
    panelWidthRef.current = panelWidth;
    const release = useCallback((opened) => {
        const current = latest.current;
        settlingTo.current = opened ? -panelWidthRef.current : 0;
        const isOpen = current.openRowId === current.rowId;
        if (opened && !isOpen)
            current.onOpenRowChange(current.rowId);
        if (!opened && isOpen)
            current.onOpenRowChange(null);
    }, []);
    const armedChange = useCallback((value) => latest.current.onArmedChange?.(value), []);
    const keepSheetScroll = useCallback(() => ownership?.keepScroll(), [ownership]);
    async function run(action) {
        if (props.busy || pending.current || action.disabled)
            return;
        pending.current = true;
        try {
            await props.onAction(action.id);
        }
        // A failure belongs to the press, not to the row: the product may have removed the row before the server refused.
        catch (error) {
            props.onError(error);
        }
        finally {
            // Recycled rows must not let an earlier request close or unlock their new action. A row that left while this
            // action was pending already released its open state in the generation cleanup above.
            if (activeGeneration.current === generation) {
                pending.current = false;
                animateTo(0);
                // Only close this row. Another row may have been opened while the action was pending (2026-09-30 review).
                if (latest.current.openRowId === latest.current.rowId)
                    latest.current.onOpenRowChange(null);
            }
        }
    }
    const draggable = !reduced && active && !props.busy && panelWidth > 0;
    const threshold = swipeActionsBehavior.activeOffsetPx;
    const pan = Gesture.Pan()
        .enabled(draggable)
        .maxPointers(1)
        // A vertical move past the same distance fails first, so the list around the row keeps its scroll.
        .activeOffsetX([-threshold, threshold])
        .failOffsetY([-threshold, threshold])
        .onStart(() => {
        cancelAnimation(offset);
        start.value = offset.value;
        felt.value = swipeActionsReveal(offset.value, panelWidth).armed ? 1 : 0;
        // Inside a Sheet the row owns this finger: the sheet body must not drag down with it.
        scheduleOnRN(keepSheetScroll);
    })
        .onUpdate((event) => {
        const next = resolveSwipeActionsOffset(start.value, sign * event.translationX, panelWidth);
        offset.value = next;
        const isArmed = swipeActionsReveal(next, panelWidth).armed ? 1 : 0;
        if (isArmed !== felt.value) {
            felt.value = isArmed;
            scheduleOnRN(haptics, "selection");
        }
        if (isArmed !== armed.value) {
            armed.value = isArmed;
            scheduleOnRN(armedChange, isArmed === 1);
        }
    })
        .onEnd((event) => {
        const opened = resolveSwipeActionsRelease(offset.value, panelWidth) === "open";
        // The speed only carries into the settle; it never decides.
        offset.value = withSpring(opened ? -panelWidth : 0, { ...swipeActionsBehavior.settle, overshootClamping: true, velocity: sign * event.velocityX });
        if (armed.value !== 0) {
            armed.value = 0;
            scheduleOnRN(armedChange, false);
        }
        scheduleOnRN(release, opened);
    });
    // The row's end edge moves in and the tiles show in the room it leaves; the row's start stays where it is. Sliding the
    // whole row moved its start out of the clip by the panel's width (up to 60% of the row), so an open row showed only its
    // trailing value and the more button, and which record it was could not be read (2026-12-18 Utilverse QA round 19
    // 다3: a record list's date title went out of view). The children keep the width they have closed (contentWidth),
    // so an opening row does not wrap its text into another height; its end is clipped under the tiles instead.
    const rowStyle = useAnimatedStyle(() => (rtl ? { marginLeft: -offset.value } : { marginRight: -offset.value }));
    const [moreWidth, setMoreWidth] = useState(0);
    const contentWidth = rowWidth > 0 && (moreWidth > 0 || !moreShown) ? rowWidth - (moreShown ? moreWidth : 0) : null;
    const toggle = () => {
        if (open) {
            animateTo(0);
            props.onOpenRowChange(null);
            return;
        }
        if (panelWidth > 0)
            animateTo(-panelWidth);
        props.onOpenRowChange(props.rowId);
    };
    const accessibilityActions = props.actions.filter(action => !action.disabled).map(action => ({ name: action.id, label: action.label }));
    const onAccessibilityAction = (event) => {
        const action = props.actions.find(candidate => candidate.id === event.nativeEvent.actionName);
        if (action)
            void run(action);
    };
    const measureRow = (event) => {
        const width = event.nativeEvent.layout.width;
        setRowWidth(previous => (previous === width ? previous : width));
    };
    const measureLabel = (id) => (event) => {
        const width = event.nativeEvent.layout.width;
        setLabelWidths(previous => (previous[id] === width ? previous : { ...previous, [id]: width }));
    };
    const surface = resolveColorReference(swipeActionsRecipe.rowSurfaces[rowSurface], palette);
    const shown = open && !props.busy;
    const moreGlyph = glyph[iconButtonRecipe.sizes[swipeActionsRecipe.more.size].glyph];
    return _jsxs(View, { accessibilityLabel: props.label, onLayout: measureRow, style: { overflow: "hidden" }, children: [_jsx(View, { pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { position: "absolute", top: 0, left: 0, right: 0, opacity: 0, alignItems: "flex-start" }, children: props.actions.map(action => _jsx(View, { onLayout: measureLabel(action.id), children: _jsx(Text, { variant: swipeActionsRecipe.tile.textVariant, numberOfLines: 1, children: action.label }) }, action.id)) }), tileWidths ? (
            // Behind the row at its end edge (left in RTL); the tiles fill the row height. Closed tiles are out of focus and
            // hit testing even while a drag shows them.
            _jsx(View, { accessibilityElementsHidden: !shown, importantForAccessibility: shown ? "auto" : "no-hide-descendants", pointerEvents: shown ? "auto" : "none", style: { position: "absolute", top: 0, bottom: 0, ...(rtl ? { left: 0 } : { right: 0 }), width: panelWidth, flexDirection: "row", direction: environment.direction }, children: props.actions.map((action, index) => (_jsx(Tile, { action: action, width: tileWidths[index], offset: offset, panelWidth: panelWidth, busy: props.busy === true, palette: palette, reduced: reduced, onPress: () => void run(action) }, action.id))) })) : null, _jsx(GestureDetector, { gesture: pan, children: _jsxs(Animated.View, { style: [{ backgroundColor: surface, flexDirection: "row", alignItems: "center", direction: environment.direction }, rowStyle], children: [_jsx(View, { style: { flex: 1, minWidth: 0, overflow: "hidden" }, children: _jsx(View, { style: contentWidth === null ? undefined : { width: contentWidth }, children: props.children }) }), moreShown ? _jsx(View, { onLayout: (event) => { const width = event.nativeEvent.layout.width; setMoreWidth(previous => (previous === width ? previous : width)); }, children: _jsx(IconButton, { label: props.actionsLabel, tone: swipeActionsRecipe.more.tone, edge: "end", size: swipeActionsRecipe.more.size, accessibilityState: { expanded: open }, accessibilityActions: props.busy ? [] : accessibilityActions, onAccessibilityAction: onAccessibilityAction, onPress: toggle, children: _jsx(LucideGlyph, { icon: Ellipsis, size: moreGlyph, color: resolveColorReference(iconButtonRecipe.tones[swipeActionsRecipe.more.tone].content, palette) }) }) }) : null] }) })] });
}
/** One flat action tile: the row height, its label on one line, the pressed layer at once and faded on release. */
function Tile({ action, width, offset, panelWidth, busy, palette, reduced, onPress }) {
    const overlay = useRef(new CoreAnimated.Value(0)).current;
    const tone = resolveSwipeActionsTileTone(action.intent);
    const disabled = busy || action.disabled === true;
    const reveal = useAnimatedStyle(() => {
        const value = swipeActionsReveal(offset.value, panelWidth);
        return { opacity: value.opacity, transform: [{ scale: value.scale }] };
    });
    const fade = () => {
        if (reduced) {
            overlay.setValue(0);
            return;
        }
        CoreAnimated.timing(overlay, { toValue: 0, duration: swipeActionsRecipe.pressed.fadeDuration, easing: CoreEasing.bezier(...easing.standard), useNativeDriver: true }).start();
    };
    const content = resolveColorReference(tone.content, palette);
    return _jsx(Animated.View, { style: [{ width, alignSelf: "stretch" }, reveal], children: _jsxs(Pressable, { accessibilityRole: "button", accessibilityLabel: action.label, accessibilityState: { disabled }, disabled: disabled, onPress: onPress, onPressIn: () => { overlay.stopAnimation(); overlay.setValue(1); }, onPressOut: fade, style: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: swipeActionsRecipe.tile.paddingHorizontal,
                backgroundColor: resolveColorReference(tone.background, palette), opacity: disabled ? opacityToken.disabled : 1 }, children: [_jsx(CoreAnimated.View, { pointerEvents: "none", style: [StyleSheet.absoluteFill, { backgroundColor: resolveColorReference(swipeActionsRecipe.pressed.overlay, palette), opacity: overlay }] }), _jsx(Text, { variant: swipeActionsRecipe.tile.textVariant, numberOfLines: 1, color: content, align: "center", children: action.label })] }) });
}
//# sourceMappingURL=swipe-actions.js.map