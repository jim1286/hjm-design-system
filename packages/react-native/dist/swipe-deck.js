import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AccessibilityInfo, AppState, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { easing } from "@hjmds/design-contracts/foundations";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { resolveAspectRatioDescriptor } from "@hjmds/design-contracts/components/aspect-ratio";
import { lockSwipeDeckAxis, resolveSwipeDeckOffset, resolveSwipeDeckRelease, swipeDeckBehavior, swipeDeckFlyTarget, swipeDeckHint, swipeDeckNextScale, swipeDeckRecipe, swipeDeckTilt, validateSwipeDeck, } from "@hjmds/design-contracts/components/swipe-deck";
import { IconButton } from "./actions.js";
import { Surface, Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
// The UI thread keeps the locked axis and the armed direction as numbers: shared values hold plain data.
const axisCodes = [null, "x", "y"];
const directionCodes = [null, "left", "right", "up"];
const axisOf = (code) => {
    "worklet";
    return axisCodes[code] ?? null;
};
const announce = (text) => {
    if (AppState.currentState === "active")
        AccessibilityInfo.announceForAccessibilityWithOptions(text, { queue: true });
};
export function SwipeDeck({ label, items, keyExtractor, renderCard, getCardLabel, actions, onCommit, onArmedChange, onUndo, undoLabel, undoIcon, canUndo = true, empty, cardAspectRatio = swipeDeckRecipe.defaults.cardAspectRatio, disabled = false, active = true, layoutStyle, }) {
    const keys = items.map(keyExtractor);
    validateSwipeDeck({
        label,
        keys,
        actionLabels: [actions.left.label, actions.right.label, ...(actions.up ? [actions.up.label] : [])],
        undo: { handler: onUndo !== undefined, label: undoLabel !== undefined && undoIcon !== undefined },
    });
    const ratio = resolveAspectRatioDescriptor({ ratio: cardAspectRatio }).ratio;
    const { environment, palette } = useHjmNativeTheme();
    const reduced = environment.reducedMotion;
    const up = actions.up !== undefined;
    const [size, setSize] = useState(null);
    const [leaving, setLeaving] = useState(null);
    const [armed, setArmedState] = useState(null);
    // The leaving card is drawn by its own layer, so the deck hides its key until it lands; the next card is grabbable
    // at once.
    const visible = leaving ? items.filter((item) => keyExtractor(item) !== leaving.key) : items;
    const top = visible[0];
    const behind = visible[1];
    const topKey = top === undefined ? null : keyExtractor(top);
    const tx = useSharedValue(0);
    const ty = useSharedValue(0);
    const startX = useSharedValue(0);
    const startY = useSharedValue(0);
    const axisCode = useSharedValue(0);
    const armedCode = useSharedValue(0);
    // The top card's own scale: 1, except right after a rest commit, when it grows from where the card behind stood.
    const topScale = useSharedValue(1);
    const latest = useRef({ items, keyExtractor, getCardLabel, onArmedChange, onCommit, visible, size, leaving });
    latest.current = { items, keyExtractor, getCardLabel, onArmedChange, onCommit, visible, size, leaving };
    const returning = useRef(null);
    const announceNext = useRef(false);
    const promoteNext = useRef(false);
    const nonce = useRef(0);
    const setArmed = useCallback((code) => {
        const direction = directionCodes[code] ?? null;
        setArmedState(direction);
        latest.current.onArmedChange?.(direction);
    }, []);
    const land = useCallback((key) => {
        const { items: current, keyExtractor: keyOf, size: measured, leaving: flying } = latest.current;
        // A card still on top after its fly-away was refused by the product: it comes back from where it went.
        if (flying?.key === key && current[0] !== undefined && keyOf(current[0]) === key && measured) {
            returning.current = { key, from: swipeDeckFlyTarget(flying.direction, measured.width, measured.height) };
        }
        setLeaving((previous) => (previous?.key === key ? null : previous));
    }, []);
    const commit = useCallback((direction, source, from) => {
        const { visible: shown, keyExtractor: keyOf, leaving: flying } = latest.current;
        const item = shown[0];
        if (item === undefined)
            return;
        const key = keyOf(item);
        // One leaving layer: a second commit before the first lands drops the first (it is already past the edge).
        if (flying)
            land(flying.key);
        nonce.current += 1;
        setLeaving({ item, key, direction, source, from, nonce: nonce.current });
        announceNext.current = true;
        // A swipe already grew the card behind with the drag; a button or accessibility action did not.
        promoteNext.current = source !== "swipe";
        if (armedCode.value !== 0) {
            armedCode.value = 0;
            setArmed(0);
        }
        latest.current.onCommit(key, direction, source);
    }, [armedCode, land, setArmed]);
    const commitFromSwipe = useCallback((direction, x, y) => commit(direction, "swipe", { x, y }), [commit]);
    // A new top card starts centred, unless it is the refused card coming back. Runs before paint so the card that took
    // the place never flashes at the previous card's offset.
    useLayoutEffect(() => {
        cancelAnimation(tx);
        cancelAnimation(ty);
        cancelAnimation(topScale);
        axisCode.value = 0;
        const back = returning.current;
        returning.current = null;
        const promote = promoteNext.current;
        promoteNext.current = false;
        if (promote && !back && !reduced && active) {
            topScale.value = swipeDeckBehavior.nextScale;
            topScale.value = withTiming(1, { duration: swipeDeckBehavior.promote.duration, easing: Easing.bezier(...easing[swipeDeckBehavior.promote.easing]) });
        }
        else {
            topScale.value = 1;
        }
        if (back && back.key === topKey && !reduced && active) {
            const spring = { ...swipeDeckBehavior.settle, overshootClamping: true };
            tx.value = back.from.x;
            ty.value = back.from.y;
            tx.value = withSpring(0, spring);
            ty.value = withSpring(0, spring);
        }
        else {
            tx.value = 0;
            ty.value = 0;
        }
        if (announceNext.current) {
            announceNext.current = false;
            if (top !== undefined)
                announce(getCardLabel(top));
        }
        // Keyed on the top card only: the rest are read when it changes.
    }, [topKey]);
    useEffect(() => () => { cancelAnimation(tx); cancelAnimation(ty); cancelAnimation(topScale); }, [tx, ty, topScale]);
    useEffect(() => {
        if (active)
            return;
        cancelAnimation(tx);
        cancelAnimation(ty);
        cancelAnimation(topScale);
        tx.value = 0;
        ty.value = 0;
        topScale.value = 1;
    }, [active, tx, ty, topScale]);
    const width = size?.width ?? 0;
    const height = size?.height ?? 0;
    const draggable = !reduced && !disabled && active && top !== undefined && width > 0;
    const settle = { ...swipeDeckBehavior.settle, overshootClamping: true };
    let pan = Gesture.Pan().enabled(draggable).maxPointers(1);
    // Without an up action the deck yields vertical drags to a scroll view around it.
    pan = up
        ? pan.minDistance(swipeDeckBehavior.axisLockPx)
        : pan.activeOffsetX([-swipeDeckBehavior.activeOffsetPx, swipeDeckBehavior.activeOffsetPx]).failOffsetY([-swipeDeckBehavior.activeOffsetPx, swipeDeckBehavior.activeOffsetPx]);
    pan = pan
        .onStart(() => {
        // A card caught while springing back continues from where it is. The y offset toward a direction without an
        // action is stored resisted; undo the resistance so the drag resumes under the finger.
        cancelAnimation(tx);
        cancelAnimation(ty);
        startX.value = tx.value;
        startY.value = ty.value < 0 && up ? ty.value : ty.value / swipeDeckBehavior.edgeResistance;
        axisCode.value = 0;
    })
        .onUpdate((event) => {
        const dx = startX.value + event.translationX;
        const dy = startY.value + event.translationY;
        if (axisCode.value === 0) {
            const locked = lockSwipeDeckAxis(dx, dy);
            axisCode.value = locked === "x" ? 1 : locked === "y" ? 2 : 0;
        }
        const offset = resolveSwipeDeckOffset(axisOf(axisCode.value), dx, dy, up);
        tx.value = offset.x;
        ty.value = offset.y;
        const hint = swipeDeckHint(axisOf(axisCode.value), offset.x, offset.y, width, up);
        const code = hint?.armed ? directionCodes.indexOf(hint.direction) : 0;
        if (code !== armedCode.value) {
            armedCode.value = code;
            scheduleOnRN(setArmed, code);
        }
    })
        .onEnd((event) => {
        // Gesture Handler reports px/s; the contract's thresholds are px/ms.
        const direction = resolveSwipeDeckRelease({
            axis: axisOf(axisCode.value), dx: tx.value, dy: ty.value, vx: event.velocityX / 1000, vy: event.velocityY / 1000, width, up,
        });
        if (direction) {
            scheduleOnRN(commitFromSwipe, direction, tx.value, ty.value);
            return;
        }
        tx.value = withSpring(0, { ...settle, velocity: event.velocityX });
        ty.value = withSpring(0, { ...settle, velocity: event.velocityY });
        if (armedCode.value !== 0) {
            armedCode.value = 0;
            scheduleOnRN(setArmed, 0);
        }
    });
    const topStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: tx.value }, { translateY: ty.value }, { rotate: `${swipeDeckTilt(tx.value, width)}deg` }, { scale: topScale.value }],
    }));
    const behindStyle = useAnimatedStyle(() => ({ transform: [{ scale: swipeDeckNextScale(tx.value, ty.value, width) }] }));
    const measure = (event) => {
        const next = { width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height };
        setSize((previous) => (previous && previous.width === next.width && previous.height === next.height ? previous : next));
    };
    const accessibilityActions = [
        { name: "swipe-left", label: actions.left.label },
        { name: "swipe-right", label: actions.right.label },
        ...(actions.up ? [{ name: "swipe-up", label: actions.up.label }] : []),
    ];
    const onAccessibilityAction = (event) => {
        const names = { "swipe-left": "left", "swipe-right": "right", "swipe-up": "up" };
        const direction = names[event.nativeEvent.actionName];
        if (direction && !disabled && active && (direction !== "up" || up))
            commit(direction, "accessibility-action", { x: 0, y: 0 });
    };
    const press = (direction) => () => commit(direction, "button", { x: tx.value, y: ty.value });
    const card = swipeDeckRecipe.card;
    const frame = (item, isTop) => (_jsx(Surface, { tone: card.tone, radius: card.radius, bordered: true, elevation: "none", padding: "none", layoutStyle: { flex: 1 }, children: renderCard(item, { top: isTop }) }));
    const buttonTone = (action) => swipeDeckRecipe.actionTones[action.tone ?? swipeDeckRecipe.defaults.tone].button;
    const order = up ? ["left", "up", "right"] : ["left", "right"];
    return (_jsxs(View, { accessibilityLabel: label, style: [{ alignSelf: "stretch", gap: swipeDeckRecipe.gap }, layoutStyle], children: [_jsx(View, { onLayout: measure, style: { width: "100%", aspectRatio: ratio }, children: size ? (_jsxs(_Fragment, { children: [top === undefined ? _jsx(View, { style: [fill, { alignItems: "center", justifyContent: "center" }], children: empty }) : null, behind !== undefined ? (_jsx(Animated.View, { pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: [fill, behindStyle], children: frame(behind, false) }, keyExtractor(behind))) : null, top !== undefined && topKey !== null ? (_jsx(GestureDetector, { gesture: pan, children: _jsxs(Animated.View, { accessible: true, accessibilityLabel: getCardLabel(top), accessibilityActions: disabled ? [] : accessibilityActions, onAccessibilityAction: onAccessibilityAction, style: [fill, topStyle], children: [frame(top, true), ["left", "right", ...(up ? ["up"] : [])].map((direction) => (_jsx(DeckHint, { direction: direction, action: actions[direction], tx: tx, ty: ty, axisCode: axisCode, width: width, up: up, palette: palette }, direction)))] }, topKey) })) : null, leaving ? (_jsx(LeavingCard, { leaving: leaving, size: { width, height }, reduced: reduced, active: active, onLand: land, hint: _jsx(HintPill, { action: actions[leaving.direction], palette: palette }), children: frame(leaving.item, false) }, `${leaving.key}:${leaving.nonce}`)) : null] })) : null }), _jsxs(View, { style: { flexDirection: "row", direction: "ltr", alignItems: "center", justifyContent: "center", gap: swipeDeckRecipe.buttons.gap }, children: [onUndo && undoLabel !== undefined && undoIcon !== undefined ? (_jsx(IconButton, { label: undoLabel, size: swipeDeckRecipe.buttons.undo.size, tone: swipeDeckRecipe.buttons.undo.tone, disabled: !canUndo || disabled || !active, onPress: onUndo, children: undoIcon })) : null, order.map((direction) => {
                        const action = actions[direction];
                        return (_jsx(IconButton, { label: action.label, size: swipeDeckRecipe.buttons.size, tone: buttonTone(action), selected: armed === direction, disabled: disabled || !active || top === undefined, onPress: press(direction), children: action.icon }, direction));
                    })] })] }));
}
const fill = { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 };
/**
 * The direction's flat pill (Tag size, no tilted stamp border) in the corner away from the drag: dragging right shows
 * it top-left, left top-right, up at the bottom centre. Its opacity is the hint progress.
 */
function DeckHint({ direction, action, tx, ty, axisCode, width, up, palette }) {
    const style = useAnimatedStyle(() => {
        const hint = swipeDeckHint(axisOf(axisCode.value), tx.value, ty.value, width, up);
        return { opacity: hint?.direction === direction ? hint.progress : 0 };
    });
    return (_jsx(Animated.View, { pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: [{ position: "absolute", ...hintPlace(direction) }, style], children: _jsx(HintPill, { action: action, palette: palette }) }));
}
/** The corner away from the motion: right → top-left, left → top-right, up → bottom centre. */
function hintPlace(direction) {
    const inset = swipeDeckRecipe.hint.inset;
    return direction === "right" ? { top: inset, left: inset }
        : direction === "left" ? { top: inset, right: inset }
            : { bottom: inset, left: 0, right: 0, alignItems: "center" };
}
function HintPill({ action, palette }) {
    const recipe = swipeDeckRecipe.hint;
    const colors = swipeDeckRecipe.actionTones[action.tone ?? swipeDeckRecipe.defaults.tone].hint;
    return (_jsxs(View, { style: {
            flexDirection: "row", alignItems: "center", gap: recipe.gap, minHeight: recipe.minHeight, paddingHorizontal: recipe.paddingHorizontal,
            borderRadius: recipe.minHeight, borderWidth: recipe.borderWidth,
            backgroundColor: resolveColorReference(colors.background, palette), borderColor: resolveColorReference(colors.border, palette),
        }, children: [_jsx(View, { style: { width: recipe.iconSize, height: recipe.iconSize, alignItems: "center", justifyContent: "center" }, children: action.icon }), _jsx(Text, { variant: recipe.textVariant, numberOfLines: 1, style: { color: resolveColorReference(colors.content, palette) }, children: action.label })] }));
}
/**
 * The committed card on its own layer: no touches, hidden from assistive tech, flying to `swipeDeckFlyTarget` with the
 * exit curve — `fly` (`motion.normal`) when it continues a swipe, `flyFromRest` (`motion.slow`) when a button or an
 * accessibility action started it at rest. It carries the direction's pill, already shown after a swipe and fading in
 * over `flyHintIn` from rest. Reduced motion fades the card where it stands over `motion.fast`, without the pill.
 */
function LeavingCard({ leaving, size, reduced, active, onLand, hint, children }) {
    const fromRest = leaving.source !== "swipe";
    const x = useSharedValue(leaving.from.x);
    const y = useSharedValue(leaving.from.y);
    const rotate = useSharedValue(swipeDeckTilt(leaving.from.x, size.width));
    const fade = useSharedValue(1);
    const hintOpacity = useSharedValue(fromRest ? 0 : 1);
    const key = leaving.key;
    useEffect(() => {
        if (!active) {
            onLand(key);
            return;
        }
        const done = (finished) => {
            "worklet";
            if (finished)
                scheduleOnRN(onLand, key);
        };
        if (reduced) {
            fade.value = withTiming(0, { duration: swipeDeckBehavior.reducedMotionDuration }, done);
        }
        else {
            const target = swipeDeckFlyTarget(leaving.direction, size.width, size.height);
            const flight = fromRest ? swipeDeckBehavior.flyFromRest : swipeDeckBehavior.fly;
            const timing = { duration: flight.duration, easing: Easing.bezier(...easing[flight.easing]) };
            x.value = withTiming(target.x, timing, done);
            y.value = withTiming(target.y, timing);
            rotate.value = withTiming(target.rotate, timing);
            if (fromRest) {
                hintOpacity.value = withTiming(1, { duration: swipeDeckBehavior.flyHintIn.duration, easing: Easing.bezier(...easing[swipeDeckBehavior.flyHintIn.easing]) });
            }
        }
        return () => { cancelAnimation(x); cancelAnimation(y); cancelAnimation(rotate); cancelAnimation(fade); cancelAnimation(hintOpacity); };
        // Started once per leaving card (the layer is keyed by it); `active` turning false lands it at once.
    }, [active]);
    const style = useAnimatedStyle(() => ({
        opacity: fade.value,
        transform: [{ translateX: x.value }, { translateY: y.value }, { rotate: `${rotate.value}deg` }],
    }));
    const hintStyle = useAnimatedStyle(() => ({ opacity: hintOpacity.value }));
    return (_jsxs(Animated.View, { pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: [fill, style], children: [children, reduced ? null : (_jsx(Animated.View, { testID: "hjm-swipe-deck-leaving-hint", style: [{ position: "absolute", ...hintPlace(leaving.direction) }, hintStyle], children: hint }))] }));
}
//# sourceMappingURL=swipe-deck.js.map