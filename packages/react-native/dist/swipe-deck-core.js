import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// SwipeDeck without react-native-reanimated and react-native-worklets: the same props, look and decisions as
// ./swipe-deck, drawn with React Native's own Animated and Gesture Handler's callbacks on the JS thread.
//
// Why a second renderer: see ./swipe-actions-core (a host that runs untrusted code cannot carry worklets). Here a drag
// moves only when this JS thread answers: while it is busy the card stands still, then catches up with the finger. The
// fly-away, the spring back and the next card's growth are native once started, and the tilt, the hint pills and the card
// behind are native functions of the top card's offset, so one write per finger move draws all of them.
//
// Its own export name, because HJM's component map allows one source per public name; the host that chose this renderer
// hands it out as SwipeDeck.
//
// The plain React parts (measuring, roles, buttons, announcements, pills) are those of ./swipe-deck; change both.
import { isValidElement, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, AppState, Easing, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { easing } from "@hjmds/design-contracts/foundations";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { resolveAspectRatioDescriptor } from "@hjmds/design-contracts/components/aspect-ratio";
import { lockSwipeDeckAxis, resolveSwipeDeckOffset, resolveSwipeDeckRelease, swipeDeckBehavior, swipeDeckFlyTarget, swipeDeckHint, swipeDeckNextScale, swipeDeckRecipe, swipeDeckTilt, validateSwipeDeck, } from "@hjmds/design-contracts/components/swipe-deck";
import { Button, IconButton } from "./actions.js";
import { Surface, Text } from "./primitives.js";
import { GlyphAppearanceProvider, useGlyphAppearance } from "./internal/glyph-appearance.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { useHjmNativeTheme } from "./provider.js";
import { steadySize, useContainerWidth, useMeasureBeforePaint } from "./internal/use-measure-before-paint.js";
import { ScreenBodyScrollContext, ScreenBodyViewportContext } from "./internal/screen-body-inset.js";
const createTrack = (at) => ({ value: new Animated.Value(at, { useNativeDriver: true }), at, run: null, listener: null });
const halt = (track) => {
    track.run = null;
    // Followed only while an animation runs: a late report would put an older position back over the finger's.
    if (track.listener !== null)
        track.value.removeListener(track.listener);
    track.listener = null;
    track.value.stopAnimation();
};
const move = (track, to) => {
    if (track.run === null && track.at === to)
        return;
    halt(track);
    track.at = to;
    track.value.setValue(to);
};
const play = (track, animation, target, done) => {
    halt(track);
    const run = {};
    track.run = run;
    // Every running value is followed, also one whose position no decision reads: React writes the value it knows into the
    // view when a card renders during the animation, and unfollowed that is where the animation began.
    track.listener = track.value.addListener(({ value }) => { track.at = value; });
    animation.start(() => {
        if (track.run !== run)
            return;
        // However it ended, unless we stopped it: a flight that something else cut short must still land.
        halt(track);
        track.at = target;
        done?.();
    });
};
const glide = (track, target, motion, done) => {
    const [x1, y1, x2, y2] = easing[motion.easing];
    play(track, Animated.timing(track.value, { toValue: target, duration: motion.duration, easing: Easing.bezier(x1, y1, x2, y2), useNativeDriver: true }), target, done);
};
/**
 * At `target` at once. Not `setValue`: native reports where it stopped the previous animation after the write, React
 * Native then commits that older position, and with nothing moving any more the card would stay there. An animation's own
 * report comes last, and its commit is also the layout that presses are measured in.
 */
const place = (track, target) => {
    if (track.run === null && track.at === target)
        return;
    play(track, Animated.timing(track.value, { toValue: target, duration: 0, useNativeDriver: true }), target);
    track.at = target;
};
const settle = (track, velocity = 0) => {
    // A speed that points away from the centre is dropped, as Reanimated drops it; core Animated would first run away
    // from the centre with it.
    const toward = velocity * -track.at > 0 ? velocity : 0;
    play(track, Animated.spring(track.value, { toValue: 0, ...swipeDeckBehavior.settle, overshootClamping: true, velocity: toward, useNativeDriver: true }), 0);
};
const createMotion = () => ({
    x: createTrack(0), y: createTrack(0), fade: createTrack(1), scale: createTrack(1),
    startX: 0, startY: 0, axis: null, flying: false,
    hints: new Animated.Value(0, { useNativeDriver: true }), hinted: false,
});
const showHints = (motion, shown) => {
    if (motion.hinted === shown)
        return;
    motion.hinted = shown;
    motion.hints.setValue(shown ? 1 : 0);
};
const cancelMotion = (motion) => { for (const track of [motion.x, motion.y, motion.fade, motion.scale])
    halt(track); };
/** Centred, untilted and opaque, with nothing running. */
const restMotion = (motion) => {
    motion.flying = false;
    motion.axis = null;
    showHints(motion, false);
    for (const track of [motion.x, motion.y])
        place(track, 0);
    for (const track of [motion.fade, motion.scale])
        place(track, 1);
};
/** `swipeDeckTilt`. */
const tiltOf = (x, width) => {
    const slope = swipeDeckTilt(1, width);
    if (slope <= 0)
        return "0deg";
    const limit = swipeDeckBehavior.maxTiltDeg, reach = limit / slope;
    return x.interpolate({ inputRange: [-reach, reach], outputRange: [`${-limit}deg`, `${limit}deg`], extrapolate: "clamp" });
};
/** `swipeDeckHint(...).progress` of one direction; the drag's axis lock keeps the other offset at 0. */
const hintOf = (direction, { x, y }, width) => {
    if (direction === "up") {
        const reach = 1 / swipeDeckHint("y", 0, -1, width, true).progress;
        return y.value.interpolate({ inputRange: [-reach, 0], outputRange: [1, 0], extrapolate: "clamp" });
    }
    const reach = 1 / swipeDeckHint("x", 1, 0, width, false).progress;
    return x.value.interpolate(direction === "right"
        ? { inputRange: [0, reach], outputRange: [0, 1], extrapolate: "clamp" }
        : { inputRange: [-reach, 0], outputRange: [1, 0], extrapolate: "clamp" });
};
/** `swipeDeckNextScale`. Native has no square root, so the two offsets are added; a drag has only one of them. */
const nextScaleOf = ({ x, y }, width) => {
    const rest = swipeDeckNextScale(0, 0, width);
    const reach = (1 - rest) / (swipeDeckNextScale(1, 0, width) - rest);
    const progress = ({ value }) => value.interpolate({ inputRange: [-reach, 0, reach], outputRange: [1, 0, 1], extrapolate: "clamp" });
    return Animated.add(progress(x), progress(y)).interpolate({ inputRange: [0, 1], outputRange: [rest, 1], extrapolate: "clamp" });
};
/**
 * The tilt of a flying card, going on from where the drag left it. It runs on the same curve as the offset, so it is a
 * straight line over the offset too and needs no animation of its own.
 */
const flightTiltOf = (x, from, target, width) => {
    const start = { x: from, rotate: swipeDeckTilt(from, width) };
    if (start.x === target.x)
        return `${start.rotate}deg`;
    const [low, high] = start.x < target.x ? [start, target] : [target, start];
    return x.interpolate({ inputRange: [low.x, high.x], outputRange: [`${low.rotate}deg`, `${high.rotate}deg`], extrapolate: "clamp" });
};
const announce = (text) => {
    if (AppState.currentState === "active")
        AccessibilityInfo.announceForAccessibilityWithOptions(text, { queue: true });
};
const isLucideIcon = (icon) => typeof icon === "function" || (typeof icon === "object" && icon !== null && !isValidElement(icon) && "render" in icon);
/** The same icon stands on a filled button and in a tinted pill, so one element cannot carry the right ink for both. */
function DeckGlyph({ icon }) {
    const { color, size } = useGlyphAppearance();
    return isLucideIcon(icon) ? _jsx(LucideGlyph, { icon: icon, size: size, color: color }) : icon;
}
/** See the file header and ./swipe-deck: a stack of cards sorted by sliding the top one, with a button row that does the same. */
export function SwipeDeckCore({ label, items, keyExtractor, renderCard, getCardLabel, actions, onCommit, onArmedChange, onUndo, undoLabel, undoIcon, canUndo = true, undoPresentation = swipeDeckRecipe.defaults.undoPresentation, empty, cardAspectRatio = swipeDeckRecipe.defaults.cardAspectRatio, disabled = false, active = true, layoutStyle, }) {
    const keys = items.map(keyExtractor);
    validateSwipeDeck({
        label,
        keys,
        actionLabels: [actions.left.label, actions.right.label, ...(actions.up ? [actions.up.label] : [])],
        undo: {
            handler: onUndo !== undefined,
            label: undoLabel !== undefined && (undoPresentation === "text" || undoIcon !== undefined),
            presentation: undoPresentation,
            icon: undoIcon !== undefined,
        },
    });
    const ratio = resolveAspectRatioDescriptor({ ratio: cardAspectRatio }).ratio;
    const { environment, palette } = useHjmNativeTheme();
    const reduced = environment.reducedMotion;
    const up = actions.up !== undefined;
    const [size, setSize] = useState(null);
    const [leaving, setLeaving] = useState(null);
    const [armed, setArmedState] = useState(null);
    // In a screen-scrolled body the deck must end inside its viewport: where it starts in the scroll content and how tall
    // the button row is decide the card's room. Before both are known the card area is laid out but no card is drawn, as
    // before the first measurement, so a card never shows at the width-only size and then shrinks.
    const bodyScroll = useContext(ScreenBodyScrollContext);
    const bodyViewport = useContext(ScreenBodyViewportContext);
    const viewport = bodyScroll === "screen" ? bodyViewport : null;
    const rootRef = useRef(null);
    const [deckTop, setDeckTop] = useState(null);
    const [buttonsHeight, setButtonsHeight] = useState(null);
    const areaRef = useRef(null), buttonsRef = useRef(null), undoRef = useRef(null);
    // Its own width again across the centred row moves it.
    const { width: undoWidth, onWidthLayout: onUndoLayout } = useContainerWidth(undoRef, undefined, steadySize);
    // The leaving card is drawn above the others until it lands, so the deck leaves its key out of the rest; the next card
    // is grabbable at once.
    const visible = leaving ? items.filter((item) => keyExtractor(item) !== leaving.key) : items;
    const top = visible[0];
    const behind = visible[1];
    const topKey = top === undefined ? null : keyExtractor(top);
    const armedNow = useRef(null);
    const motions = useRef(new Map()).current;
    const motionOf = (key) => {
        const known = motions.get(key);
        if (known)
            return known;
        const made = createMotion();
        motions.set(key, made);
        return made;
    };
    const width = size?.width ?? 0;
    const height = size?.height ?? 0;
    const latest = useRef({ keyExtractor, onArmedChange, onCommit, visible, leaving, width, up, reduced });
    latest.current = { keyExtractor, onArmedChange, onCommit, visible, leaving, width, up, reduced };
    const announceNext = useRef(false);
    const nonce = useRef(0);
    const arm = useCallback((direction) => {
        if (armedNow.current === direction)
            return;
        armedNow.current = direction;
        setArmedState(direction);
        latest.current.onArmedChange?.(direction);
    }, []);
    // A card still on top after its fly-away was refused by the product: it is drawn as the top card again and springs back.
    const land = useCallback((key) => setLeaving((previous) => (previous?.key === key ? null : previous)), []);
    /** `key` is the card the person acted on; false when it is not the one on top. */
    const commit = useCallback((key, direction, source, from) => {
        const { visible: shown, keyExtractor: keyOf, leaving: flying, width: cardWidth, up: hasUp, reduced: still } = latest.current;
        const item = shown[0], next = shown[1];
        if (item === undefined || keyOf(item) !== key)
            return false;
        // One leaving layer: a second commit before the first lands drops the first (it is already past the edge).
        if (flying)
            land(flying.key);
        const motion = motionOf(key);
        // From rest the pill fades in, from what a card on its way back to the centre still shows of it.
        const hint = source === "swipe" ? null : swipeDeckHint(motion.axis, from.x, from.y, cardWidth, hasUp);
        nonce.current += 1;
        const made = { item, key, direction, source, from, nonce: nonce.current, pill: createTrack(hint?.direction === direction ? hint.progress : 0) };
        setLeaving(made);
        motion.flying = true;
        // The card behind is drawn from this one's offset until React puts it on top. The size it then goes on from is ready
        // before that render, in a value nothing draws yet: written after it, the card would be seen at full size first.
        if (next !== undefined)
            motionOf(keyOf(next)).scale = createTrack(still ? 1 : swipeDeckNextScale(from.x, from.y, cardWidth));
        // Noted before React renders it: on a busy JS thread a card caught and flicked again has two releases waiting, and
        // both ran on the last render's cards, committing the one card twice.
        latest.current = { ...latest.current, visible: shown.slice(1), leaving: made };
        announceNext.current = true;
        arm(null);
        latest.current.onCommit(key, direction, source);
        return true;
    }, [arm, land]);
    const commitFromSwipe = useCallback((key, direction, x, y) => {
        if (commit(key, direction, "swipe", { x, y }))
            return;
        // The card had left the top before its release was heard (a button took it, or the product changed the list): it must
        // not commit whichever card stands there now. If the card only went behind, it goes back to the centre.
        const motion = motions.get(key);
        if (motion && latest.current.leaving?.key !== key)
            restMotion(motion);
    }, [commit, motions]);
    // Keyed on the top card only: the name is read when it changes.
    useLayoutEffect(() => {
        if (!announceNext.current)
            return;
        announceNext.current = false;
        if (top !== undefined)
            announce(getCardLabel(top));
    }, [topKey]);
    // A card the product removes under the finger takes its gesture handler with it, so its `onEnd` is never heard here and
    // the button it armed would stay selected.
    useLayoutEffect(() => arm(null), [arm, topKey]);
    const draggable = !reduced && !disabled && active && top !== undefined && width > 0;
    const measure = (next) => {
        // A hidden parent lays the deck out at 0; the cards keep the size they had.
        if (next.width <= 0)
            return;
        setSize((previous) => (previous && previous.width === next.width && previous.height === next.height ? previous : { width: next.width, height: next.height }));
    };
    // The size, the place and the button row are read before the first paint: from onLayout alone the deck was empty for
    // several frames (2026-12-23). The area is read after every commit until onLayout answers, because the room the others
    // leave (`cardRoom`) changes it.
    const laidOut = useRef(false);
    useMeasureBeforePaint(areaRef, () => !laidOut.current, measure);
    useMeasureBeforePaint(buttonsRef, viewport !== null && buttonsHeight === null, (frame) => setButtonsHeight(frame.height));
    // Where the deck starts in the body's scroll content, read again when the viewport changes (a keyboard, a host that
    // resized the body) and when the deck itself lays out.
    const placeInBody = useCallback(() => {
        const content = viewport?.content();
        if (!content || !rootRef.current)
            return;
        rootRef.current.measureLayout(content, (_x, y) => setDeckTop((previous) => (previous === y ? previous : y)));
    }, [viewport]);
    useLayoutEffect(placeInBody, [placeInBody]);
    const cardRoom = viewport && viewport.visibleBottom !== null && deckTop !== null && buttonsHeight !== null
        ? Math.max(swipeDeckRecipe.card.minHeight, viewport.visibleBottom - deckTop - swipeDeckRecipe.gap - buttonsHeight)
        : null;
    const placed = viewport === null || cardRoom !== null;
    // Back to front. A card moves along this list by its key alone ([b, a] → [c, b, a leaving] → [c, b]) and every role
    // draws the same tree, so React keeps its views, and the photos in them, through a commit.
    const drawn = size && placed ? [
        ...(behind !== undefined ? [{ key: keyExtractor(behind), item: behind, role: "behind" }] : []),
        ...(top !== undefined && topKey !== null ? [{ key: topKey, item: top, role: "top" }] : []),
        ...(leaving ? [{ key: leaving.key, item: leaving.item, role: "leaving" }] : []),
    ] : [];
    useLayoutEffect(() => {
        const kept = new Set(drawn.map(({ key }) => key));
        for (const [key, motion] of motions) {
            if (kept.has(key))
                continue;
            cancelMotion(motion);
            motions.delete(key);
        }
    });
    useEffect(() => () => { for (const motion of motions.values())
        cancelMotion(motion); }, [motions]);
    const topPoint = () => {
        const motion = topKey === null ? undefined : motions.get(topKey);
        return { x: motion?.x.at ?? 0, y: motion?.y.at ?? 0 };
    };
    const accessibilityActions = [
        { name: "swipe-left", label: actions.left.label },
        { name: "swipe-right", label: actions.right.label },
        ...(actions.up ? [{ name: "swipe-up", label: actions.up.label }] : []),
    ];
    const onAccessibilityAction = (event) => {
        const names = { "swipe-left": "left", "swipe-right": "right", "swipe-up": "up" };
        const direction = names[event.nativeEvent.actionName];
        if (direction && !disabled && active && (direction !== "up" || up) && topKey !== null)
            commit(topKey, direction, "accessibility-action", topPoint());
    };
    const press = (direction) => () => { if (topKey !== null)
        commit(topKey, direction, "button", topPoint()); };
    const buttonTone = (action) => swipeDeckRecipe.actionTones[action.tone ?? swipeDeckRecipe.defaults.tone].button;
    const order = up ? ["left", "up", "right"] : ["left", "right"];
    const undo = onUndo && undoLabel !== undefined && undoPresentation === "text" ? (_jsx(Button, { size: swipeDeckRecipe.buttons.undo.text.size, tone: swipeDeckRecipe.buttons.undo.text.tone, disabled: !canUndo || disabled || !active, onPress: onUndo, children: undoLabel })) : onUndo && undoLabel !== undefined && undoIcon !== undefined ? (_jsx(IconButton, { label: undoLabel, size: swipeDeckRecipe.buttons.undo.size, tone: swipeDeckRecipe.buttons.undo.tone, disabled: !canUndo || disabled || !active, onPress: onUndo, children: _jsx(DeckGlyph, { icon: undoIcon }) })) : null;
    return (
    // The root and the card area shrink in a bounded column; the area keeps its ratio as it does (Yoga sizes the cross
    // axis from the ratio after flexing) and centres. A screen body's room caps it the same way (`maxHeight`).
    _jsxs(View, { ref: rootRef, onLayout: viewport ? placeInBody : undefined, accessibilityLabel: label, style: [{ alignSelf: "stretch", flexShrink: 1, gap: swipeDeckRecipe.gap }, layoutStyle], children: [_jsx(View, { ref: areaRef, onLayout: ({ nativeEvent: { layout } }) => { if (layout.width > 0)
                    laidOut.current = true; measure(layout); }, style: { width: "100%", aspectRatio: ratio, flexShrink: 1, alignSelf: "center", ...(cardRoom === null ? {} : { maxHeight: cardRoom }) }, children: size && placed ? (_jsxs(_Fragment, { children: [top === undefined ? _jsx(View, { style: [fill, { alignItems: "center", justifyContent: "center" }], children: empty }) : null, drawn.map(({ key, item, role }) => (_jsx(DeckCard, { itemKey: key, role: role, motion: motionOf(key), front: role === "behind" && topKey !== null ? motionOf(topKey) : null, leaving: leaving, width: width, height: height, up: up, reduced: reduced, active: active, draggable: draggable, arm: arm, onSwipe: commitFromSwipe, onLand: land, name: getCardLabel(item), accessibilityActions: disabled ? [] : accessibilityActions, onAccessibilityAction: onAccessibilityAction, actions: actions, palette: palette, children: renderCard(item, { top: role === "top" }) }, key)))] })) : null }), _jsxs(View, { ref: buttonsRef, onLayout: viewport ? (event) => setButtonsHeight(event.nativeEvent.layout.height) : undefined, style: { flexDirection: "row", direction: "ltr", alignItems: "center", justifyContent: "center", gap: swipeDeckRecipe.buttons.gap }, children: [undo ? _jsx(View, { ref: undoRef, testID: "hjm-swipe-deck-undo", onLayout: (event) => onUndoLayout(event.nativeEvent.layout.width), children: undo }) : null, order.map((direction) => {
                        const action = actions[direction];
                        return (_jsx(IconButton, { label: action.label, size: swipeDeckRecipe.buttons.size, tone: buttonTone(action), selected: armed === direction, disabled: disabled || !active || top === undefined, onPress: press(direction), children: _jsx(DeckGlyph, { icon: action.icon }) }, direction));
                    }), undo ? _jsx(View, { testID: "hjm-swipe-deck-balance", style: { flexShrink: 1, width: (undoWidth ?? 0) + swipeDeckRecipe.buttons.gap, marginLeft: -swipeDeckRecipe.buttons.gap } }) : null] })] }));
}
const fill = { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 };
/**
 * One card, in the same tree whether it stands behind, on top or is leaving: only props change with the role. Only the
 * top card takes touches and is read by assistive tech. How each role moves is told at ./swipe-deck.
 */
function DeckCard({ itemKey, role, motion, front, leaving, width, height, up, reduced, active, draggable, arm, onSwipe, onLand, name, accessibilityActions, onAccessibilityAction, actions, palette, children, }) {
    const isTop = role === "top";
    const previousRole = useRef(null);
    const flight = role === "leaving" ? leaving : null;
    const target = useMemo(() => (flight ? swipeDeckFlyTarget(flight.direction, width, height) : null), [flight?.nonce]);
    // Every movement a change of role starts is started here, in one layout effect: React runs all layout cleanups of a
    // commit before its new layout effects, so the flight is cancelled first and the spring back starts after it.
    useLayoutEffect(() => {
        const before = previousRole.current;
        previousRole.current = role;
        const { x, y, fade } = motion;
        if (flight && target) {
            if (!active) {
                onLand(itemKey);
                return;
            }
            motion.flying = true;
            const { pill, direction, source } = flight;
            const done = () => onLand(itemKey);
            if (reduced) {
                // The curve Reanimated's `withTiming` takes when none is given, as ./swipe-deck does here.
                play(fade, Animated.timing(fade.value, { toValue: 0, duration: swipeDeckBehavior.reducedMotionDuration, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), 0, done);
            }
            else {
                const fromRest = source !== "swipe";
                const speed = fromRest ? swipeDeckBehavior.flyFromRest : swipeDeckBehavior.fly;
                // The landing is heard on the axis the card flies along; the other one may have nowhere to go.
                const upward = direction === "up";
                glide(x, target.x, speed, upward ? undefined : done);
                glide(y, target.y, speed, upward ? done : undefined);
                if (fromRest) {
                    showHints(motion, true);
                    glide(pill, 1, swipeDeckBehavior.flyHintIn);
                }
            }
            return () => { for (const track of [x, y, fade, pill])
                halt(track); };
        }
        if (role === "behind" && before !== null && before !== role) {
            // Drawn from the front card's offset now; its own size is no longer on a view.
            halt(motion.scale);
            motion.scale = createTrack(1);
        }
        if (!active) {
            restMotion(motion);
            return;
        }
        if (before === null || before === role)
            return;
        if (role === "behind") {
            // An undo put another card on top: this one may have been under the finger.
            restMotion(motion);
        }
        else if (before === "leaving") {
            // Refused, or undone in flight: back to the centre from wherever it got to.
            motion.flying = false;
            motion.axis = null;
            showHints(motion, false);
            for (const track of [motion.scale, fade])
                place(track, 1);
            if (reduced)
                for (const track of [x, y])
                    place(track, 0);
            else
                for (const track of [x, y])
                    settle(track);
        }
        else if (leaving && !reduced && motion.scale.at < 1) {
            glide(motion.scale, 1, swipeDeckBehavior.promote);
        }
        else {
            // Without a commit (the product changed the list) it is just there.
            place(motion.scale, 1);
        }
        return;
    }, [role, leaving?.nonce, active]);
    // A render during a drag builds a new gesture whose handlers finish this one, so the drag's state is in the motion.
    // A committed card keeps its detector, so a finger still on it must not move it: every callback stops at `flying`.
    const pan = Gesture.Pan()
        // Without it Gesture Handler sends the events to Reanimated: the worklets Babel plugin marks these callbacks too.
        .runOnJS(true)
        .onStart(() => {
        if (motion.flying)
            return;
        // A card caught while springing back continues from where it is. The y offset toward a direction without an
        // action is stored resisted; undo the resistance so the drag resumes under the finger.
        halt(motion.x);
        halt(motion.y);
        motion.startX = motion.x.at;
        motion.startY = motion.y.at < 0 && up ? motion.y.at : motion.y.at / swipeDeckBehavior.edgeResistance;
        motion.axis = null;
    })
        .onUpdate((event) => {
        if (motion.flying)
            return;
        const dx = motion.startX + event.translationX;
        const dy = motion.startY + event.translationY;
        if (motion.axis === null) {
            motion.axis = lockSwipeDeckAxis(dx, dy);
            if (motion.axis !== null)
                showHints(motion, true);
        }
        const offset = resolveSwipeDeckOffset(motion.axis, dx, dy, up);
        move(motion.x, offset.x);
        move(motion.y, offset.y);
        const hint = swipeDeckHint(motion.axis, offset.x, offset.y, width, up);
        arm(hint?.armed ? hint.direction : null);
    })
        .onEnd((event, success) => {
        // However the drag ends no button stays armed, including one that armed just as a button press took the card.
        arm(null);
        if (motion.flying)
            return;
        const x = motion.x.at, y = motion.y.at;
        // Gesture Handler reports px/s; the contract's thresholds are px/ms. A cancelled drag (the card left the top, the
        // deck was disabled) was not let go by the person, so it never commits.
        const direction = success ? resolveSwipeDeckRelease({
            axis: motion.axis, dx: x, dy: y, vx: event.velocityX / 1000, vy: event.velocityY / 1000, width, up,
        }) : null;
        if (direction) {
            onSwipe(itemKey, direction, x, y);
            return;
        }
        settle(motion.x, event.velocityX);
        settle(motion.y, event.velocityY);
    })
        .enabled(isTop && draggable)
        .maxPointers(1);
    // Without an up action the deck yields vertical drags to a scroll view around it. Decided natively, whatever this
    // thread does.
    if (up)
        pan.minDistance(swipeDeckBehavior.axisLockPx);
    else
        pan.activeOffsetX([-swipeDeckBehavior.activeOffsetPx, swipeDeckBehavior.activeOffsetPx]).failOffsetY([-swipeDeckBehavior.activeOffsetPx, swipeDeckBehavior.activeOffsetPx]);
    const tilt = useMemo(() => tiltOf(motion.x.value, width), [motion, width]);
    const flightTilt = useMemo(() => (flight && target ? flightTiltOf(motion.x.value, flight.from.x, target, width) : null), [motion, target]);
    const behindScale = useMemo(() => (front ? nextScaleOf(front, width) : null), [front, width]);
    const card = swipeDeckRecipe.card;
    const hints = isTop ? ["left", "right", ...(up ? ["up"] : [])]
        : flight && !reduced ? [flight.direction] : [];
    return (_jsx(GestureDetector, { gesture: pan, children: _jsxs(Animated.View, { collapsable: false, pointerEvents: isTop ? "auto" : "none", accessible: isTop, accessibilityElementsHidden: !isTop, importantForAccessibility: isTop ? "auto" : "no-hide-descendants", accessibilityLabel: isTop ? name : undefined, accessibilityActions: isTop ? accessibilityActions : [], onAccessibilityAction: isTop ? onAccessibilityAction : undefined, style: [fill, {
                    opacity: motion.fade.value,
                    transform: [
                        { translateX: motion.x.value }, { translateY: motion.y.value },
                        { rotate: flightTilt ?? tilt },
                        { scale: behindScale ?? motion.scale.value },
                    ],
                }], children: [_jsx(Surface, { tone: card.tone, radius: card.radius, bordered: true, elevation: "none", padding: "none", layoutStyle: { flex: 1 }, children: children }), _jsx(Animated.View, { pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: [fill, { opacity: motion.hints }], children: hints.map((direction) => (_jsx(DeckHint, { direction: direction, action: actions[direction], motion: motion, leaving: !isTop, pill: flight && flight.source !== "swipe" ? flight.pill.value : null, width: width, palette: palette }, direction))) })] }) }));
}
/**
 * The direction's flat pill (Tag size, no tilted stamp border) in the corner away from the drag: dragging right shows
 * it top-left, left top-right, up at the bottom centre.
 */
function DeckHint({ direction, action, motion, leaving, pill, width, palette }) {
    const progress = useMemo(() => hintOf(direction, motion, width), [direction, motion, width]);
    return (_jsx(Animated.View, { testID: leaving ? "hjm-swipe-deck-leaving-hint" : undefined, pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: [{ position: "absolute", ...hintPlace(direction) }, { opacity: pill ?? progress }], children: _jsx(HintPill, { action: action, palette: palette }) }));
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
        }, children: [_jsx(View, { style: { width: recipe.iconSize, height: recipe.iconSize, alignItems: "center", justifyContent: "center" }, children: _jsx(GlyphAppearanceProvider, { color: resolveColorReference(colors.content, palette), size: recipe.iconSize, children: _jsx(DeckGlyph, { icon: action.icon }) }) }), _jsx(Text, { variant: recipe.textVariant, numberOfLines: 1, style: { color: resolveColorReference(colors.content, palette) }, children: action.label })] }));
}
//# sourceMappingURL=swipe-deck-core.js.map