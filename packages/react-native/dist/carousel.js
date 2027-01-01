import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, AppState, PanResponder, Pressable, ScrollView, View } from "react-native";
import { carouselRecipe, resolveCarouselDescriptor, getCarouselNavigationTarget, isCarouselAutoplayActive, resolvePageIndicator, getPageIndicatorTarget, resolveCarouselDragAxis, resolveCarouselDragOffset, resolveCarouselRelease, } from "@hjmds/design-contracts/components/carousel";
import { Button, IconButton } from "./actions.js";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { cardLiftRoom } from "./internal/card-lift.js";
import { resolveIconButtonPresentation } from "@hjmds/design-contracts/recipes";
import { glyph, spring } from "@hjmds/design-contracts/foundations";
import { ChevronGlyph } from "./internal/lucide-glyph.js";
import { useHjmNativeTheme } from "./provider.js";
import { useControllableState } from "./internal/state.js";
/** A finger that has rested this long (ms) before it lifts hands over no speed: PanResponder keeps the last move's. */
const restedFinger = 100;
/**
 * Carousel's position dots for a product-owned pager. The row is one adjustable element, like a platform page
 * control, so a screen reader hears "label: page name" and swipes up/down to move; each dot is a 44pt target.
 */
export function PageIndicator({ label, count, currentIndex, maxVisibleDots, interactive = true, density = "comfortable", onCurrentIndexChange, composeAccessibleName, labels, tone = "brand", layoutStyle, testID }) {
    const { palette } = useHjmNativeTheme();
    const currentColor = tone === "neutral" ? carouselRecipe.dot.color.currentNeutral : carouselRecipe.dot.color.current;
    if (!label.trim() || !labels.previous.trim() || !labels.next.trim())
        throw new TypeError("PageIndicator labels must not be empty");
    const descriptor = { count, currentIndex, ...(maxVisibleDots === undefined ? {} : { maxVisibleDots }) };
    const dots = resolvePageIndicator(descriptor, composeAccessibleName);
    const current = dots.find(dot => dot.current);
    const move = (intent) => onCurrentIndexChange(getPageIndicatorTarget(descriptor, intent));
    if (!interactive)
        return _jsx(View, { testID: testID, accessible: true, accessibilityRole: "image", accessibilityLabel: current.accessibleName, style: [{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: carouselRecipe.dot.compactGap }, layoutStyle], children: dots.map(dot => _jsx(View, { accessible: false, style: { width: carouselRecipe.dot.diameter, height: carouselRecipe.dot.diameter,
                    borderRadius: carouselRecipe.dot.diameter / 2,
                    backgroundColor: resolveColorReference(dot.current ? currentColor : carouselRecipe.dot.color.inactive, palette), transform: [{ scale: dot.scale }] } }, dot.index)) });
    return _jsx(View, { testID: testID, accessible: true, accessibilityRole: "adjustable", accessibilityLabel: `${label}: ${current.accessibleName}`, accessibilityValue: { min: 1, max: count, now: current.position, text: current.accessibleName }, accessibilityActions: [{ name: "increment", label: labels.next }, { name: "decrement", label: labels.previous }], onAccessibilityAction: ({ nativeEvent }) => { if (nativeEvent.actionName === "increment")
            move("next"); if (nativeEvent.actionName === "decrement")
            move("previous"); }, 
        // A bounded window of dots is one row: in a pill as wide as the dots, the pill's border left less than that and the
        // last dot wrapped out of sight (2027-01-01 Utilverse home, one dot for two pages).
        style: [{ flexDirection: "row", flexShrink: maxVisibleDots === undefined ? 1 : 0, flexWrap: maxVisibleDots === undefined ? "wrap" : "nowrap", justifyContent: "center" }, layoutStyle], children: dots.map((dot) => _jsx(Pressable, { accessible: false, accessibilityLabel: dot.accessibleName, onPress: () => onCurrentIndexChange(dot.index), style: { alignItems: "center", height: carouselRecipe.dot.hitTarget, justifyContent: "center", width: density === "compact" ? carouselRecipe.dot.compactHitWidth : carouselRecipe.dot.hitTarget }, children: _jsx(View, { style: { backgroundColor: resolveColorReference(dot.current ? currentColor : carouselRecipe.dot.color.inactive, palette), borderRadius: carouselRecipe.dot.diameter / 2, height: carouselRecipe.dot.diameter, width: carouselRecipe.dot.diameter, transform: [{ scale: dot.scale }] } }) }, dot.index)) });
}
export function Carousel({ label, slides, renderSlide, composeAccessibleName, labels, autoplay, currentKey, defaultCurrentKey, onCurrentKeyChange, layoutStyle, swipeEnabled = true, slideMaxHeight, reserveHeight = false, indicator }) {
    const { environment, palette, tokens } = useHjmNativeTheme();
    const [storedCurrent, setCurrent] = useControllableState({
        ...(currentKey === undefined ? {} : { value: currentKey }),
        defaultValue: defaultCurrentKey ?? slides[0]?.id ?? "",
        ...(onCurrentKeyChange === undefined ? {} : { onChange: onCurrentKeyChange }),
    });
    const previousIndex = useRef(null);
    // A host can delete the current uncontrolled slide after mount. Keep its place
    // in the collection (or the new last slide); explicit invalid keys still fail validation.
    const recovering = currentKey === undefined && previousIndex.current !== null && !slides.some(slide => slide.id === storedCurrent);
    const current = recovering ? slides[Math.min(previousIndex.current, slides.length - 1)]?.id ?? storedCurrent : storedCurrent;
    useLayoutEffect(() => {
        previousIndex.current = slides.findIndex(slide => slide.id === current);
        if (recovering)
            setCurrent(current);
    }, [current, recovering, slides, setCurrent]);
    const descriptor = { slides, currentKey: current, ...(autoplay ? { autoplay } : {}) };
    const resolved = resolveCarouselDescriptor(descriptor, { composeAccessibleName });
    if (!label.trim() || Object.values(labels).some((value) => !value.trim()))
        throw new TypeError("Carousel labels must not be empty");
    const { pause, resume } = labels;
    if (autoplay && !(pause && resume))
        throw new TypeError("Carousel autoplay needs pause and resume labels");
    if (slideMaxHeight !== undefined && (!Number.isFinite(slideMaxHeight) || slideMaxHeight <= 0))
        throw new TypeError("Carousel slideMaxHeight must be finite and positive");
    const [rotating, setRotating] = useState(autoplay !== undefined);
    const [foreground, setForeground] = useState(AppState.currentState === "active");
    // Wait for the platform's answer before rotating: a screen reader can explore
    // content without moving keyboard focus, so focus handlers alone are insufficient.
    const [screenReader, setScreenReader] = useState(true);
    const alive = useRef(true);
    useEffect(() => {
        alive.current = true;
        void AccessibilityInfo.isScreenReaderEnabled().then((enabled) => { if (alive.current)
            setScreenReader(enabled); }, () => { });
        const reader = AccessibilityInfo.addEventListener("screenReaderChanged", setScreenReader);
        const app = AppState.addEventListener("change", (state) => setForeground(state === "active"));
        return () => { alive.current = false; reader.remove(); app.remove(); };
    }, []);
    const last = current === slides.at(-1).id;
    const playing = isCarouselAutoplayActive(autoplay, { reducedMotion: environment.reducedMotion, paused: !rotating || !foreground || screenReader || last });
    useEffect(() => {
        if (!playing || !autoplay)
            return;
        const timer = setTimeout(() => setCurrent(getCarouselNavigationTarget(descriptor, "next")), autoplay.intervalMs);
        return () => clearTimeout(timer);
    }, [playing, autoplay?.intervalMs, current, slides, setCurrent]);
    function select(key) {
        setRotating(false);
        if (key === current)
            return;
        setCurrent(key);
        if (screenReader)
            AccessibilityInfo.announceForAccessibility(resolved.find((slide) => slide.id === key).accessibleName);
    }
    function move(intent) { select(getCarouselNavigationTarget(descriptor, intent)); }
    const currentIndex = slides.findIndex((slide) => slide.id === current);
    const sign = environment.direction === "rtl" ? -1 : 1;
    const [width, setWidth] = useState(0);
    // Native from the start, so the finger and the spring drive one value. Every slide adds its own fixed place to it.
    const [track] = useState(() => new Animated.Value(0, { useNativeDriver: true }));
    // Dragged or still settling: the neighbours are drawn and the frame clips them.
    const [moving, setMoving] = useState(false);
    // What the last release asked for. `shift` is how many places the slides travel if the owner takes `key`.
    const [release, setRelease] = useState(null);
    // Which place on the strip the current slide holds. A released drag moves to the next place instead of putting the
    // strip back to its start, so the commit that turns the page moves nothing: a native value and a React commit do not
    // land in the same frame, and re-centring showed the wrong slide for one. Other changes swap the slide in its place.
    const [place, setPlace] = useState({ key: current, slot: 0 });
    if (place.key !== current)
        setPlace({ key: current, slot: place.slot + (release?.key === current ? release.shift : 0) });
    const rest = -sign * place.slot * width;
    /** The finger that holds the slides: where they stood when it took them (null until the native side answers), its travel, and whether they follow it. */
    const finger = useRef(null);
    const releaseVelocity = useRef(0);
    useLayoutEffect(() => {
        if (finger.current)
            return;
        if (!moving) {
            track.setValue(rest);
            return;
        }
        // Started after the commit, which drew the slides where the finger left them; nothing renders until it ends.
        const velocity = releaseVelocity.current;
        releaseVelocity.current = 0;
        Animated.spring(track, { toValue: rest, velocity, ...spring[carouselRecipe.drag.settleSpring], useNativeDriver: true })
            .start(({ finished }) => { if (finished) {
            setMoving(false);
            setRelease(null);
        } });
    }, [moving, release, rest, track]);
    useEffect(() => () => track.stopAnimation(), [track]);
    const latest = useRef({ width, rest, sign, moving, select, slides, currentIndex, reducedMotion: environment.reducedMotion });
    latest.current = { width, rest, sign, moving, select, slides, currentIndex, reducedMotion: environment.reducedMotion };
    const vertical = useRef(false);
    // Created once: a responder made again on a render forgets the gesture it is in the middle of.
    const [swipe] = useState(() => {
        let entry = 0;
        /** The finger's distance in reading direction, positive toward the previous slide. */
        const drag = () => {
            const held = finger.current;
            const { width: size, sign: toReading, slides: items, currentIndex: index } = latest.current;
            return { distance: held ? ((held.base ?? 0) + held.entry + held.travel) * toReading : 0, size, hasPrevious: index > 0, hasNext: index < items.length - 1 };
        };
        const follow = () => {
            if (!finger.current || finger.current.base === null || !finger.current.tracked)
                return;
            track.setValue(latest.current.rest + latest.current.sign * resolveCarouselDragOffset(drag()));
        };
        const letGo = (velocity, turns) => {
            if (!finger.current)
                return;
            const { tracked } = finger.current;
            const { sign: toReading, slides: items, currentIndex: index, select: choose } = latest.current;
            const shift = turns ? resolveCarouselRelease({ ...drag(), velocity: velocity * toReading, reducedMotion: !tracked }) : 0;
            finger.current = null;
            const target = items[index + shift].id;
            if (tracked) {
                releaseVelocity.current = velocity;
                setRelease({ key: target, shift });
            }
            if (shift !== 0)
                choose(target);
        };
        return PanResponder.create({
            // Decided once per touch, so a finger that set out to scroll the page cannot turn a slide later. A tap stays with the content.
            onMoveShouldSetPanResponder: (_, { dx, dy, numberActiveTouches }) => {
                if (vertical.current || latest.current.width === 0 || numberActiveTouches !== 1)
                    return false;
                const axis = resolveCarouselDragAxis(dx, dy);
                vertical.current = axis === "vertical";
                if (axis !== "horizontal")
                    return false;
                // The slides start under the finger instead of jumping the lock distance, and a flick keeps what it travelled past it.
                entry = latest.current.reducedMotion ? dx : dx - Math.sign(dx) * carouselRecipe.drag.lockDistance;
                return true;
            },
            onPanResponderGrant: () => {
                setRotating(false);
                const held = { base: 0, entry, travel: 0, movedAt: Date.now(), tracked: !latest.current.reducedMotion };
                finger.current = held;
                if (!held.tracked)
                    return;
                if (latest.current.moving) {
                    // Caught while settling: go on from where the slides are.
                    held.base = null;
                    track.stopAnimation((value) => { held.base = value - latest.current.rest; if (finger.current === held)
                        follow(); });
                }
                else
                    follow();
                setMoving(true);
            },
            onPanResponderMove: (_, { dx }) => {
                if (!finger.current)
                    return;
                finger.current.travel = dx;
                finger.current.movedAt = Date.now();
                follow();
            },
            onPanResponderRelease: (_, { vx }) => letGo(finger.current && Date.now() - finger.current.movedAt <= restedFinger ? vx * 1000 : 0, true),
            onPanResponderTerminate: () => letGo(0, false),
        });
    });
    const selected = resolved.find((slide) => slide.current);
    const drawn = (index) => index === currentIndex || (moving && Math.abs(index - currentIndex) === 1);
    const chevronColor = resolveIconButtonPresentation("ghost", palette, false).content;
    const lift = cardLiftRoom(tokens);
    return _jsxs(View, { style: [{ gap: carouselRecipe.sizes.medium.gap, direction: environment.direction }, layoutStyle], children: [autoplay && pause && resume ? _jsx(Button, { tone: "ghost", disabled: environment.reducedMotion || screenReader, onPress: () => { if (last)
                    setCurrent(slides[0].id); setRotating(!rotating || last); }, children: rotating && !last && !environment.reducedMotion && !screenReader ? pause : resume }) : null, _jsx(View, { ...(swipeEnabled ? swipe.panHandlers : {}), onTouchStart: () => { vertical.current = false; setRotating(false); }, onFocus: () => setRotating(false), onLayout: ({ nativeEvent }) => setWidth(nativeEvent.layout.width), 
                // reserveHeight: slides overlap in one row (each gives its width back as a negative margin), so the row is as tall as the tallest.
                // Clipped only while slides move, with room above and below for a card's lift: losing it as the finger took hold
                // read as a flicker. Sideways there is none, or the next slide would show at the edge before the drag.
                style: [reserveHeight && { flexDirection: "row", alignItems: "flex-start" }, moving && { overflow: "hidden", paddingTop: tokens.spacing.xs, marginTop: -tokens.spacing.xs, paddingBottom: lift.paddingBottom, ...lift.viewport }], children: resolved.map((slide, index) => _jsx(Animated.View, { style: [
                        // A neighbour lies over the frame without giving it its height.
                        reserveHeight ? { width: "100%", flexShrink: 0, marginEnd: "-100%", opacity: drawn(index) ? 1 : 0 } : !drawn(index) ? { display: "none" } : slide.inert && { position: "absolute", top: tokens.spacing.xs, left: 0, right: 0 },
                        // The place is on the slide and not on a strip round them all: Android hands a touch only to what lies inside its parent.
                        drawn(index) && { transform: [{ translateX: track }, { translateX: sign * (place.slot + index - currentIndex) * width }] }
                    ], accessibilityElementsHidden: slide.inert, importantForAccessibility: slide.inert ? "no-hide-descendants" : "auto", pointerEvents: slide.inert ? "none" : "auto", children: slideMaxHeight === undefined ? renderSlide(slide) : _jsx(ScrollView, { style: { maxHeight: slideMaxHeight, flexGrow: 0 }, children: renderSlide(slide) }) }, slide.id)) }), _jsxs(View, { accessibilityLabel: labels.navigation, onFocus: () => setRotating(false), style: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: tokens.spacing.xs }, children: [_jsx(IconButton, { label: labels.previous, tone: "ghost", disabled: current === slides[0].id, onPress: () => move("previous"), children: _jsx(ChevronGlyph, { direction: "start", size: glyph[carouselRecipe.sizes.medium.controlIcon], color: chevronColor }) }), _jsx(PageIndicator, { ...indicator, label: label, count: slides.length, currentIndex: selected.position - 1, composeAccessibleName: ({ position }) => resolved[position - 1].accessibleName, labels: { previous: labels.previous, next: labels.next }, onCurrentIndexChange: (index) => select(slides[index].id) }), _jsx(IconButton, { label: labels.next, tone: "ghost", disabled: last, onPress: () => move("next"), children: _jsx(ChevronGlyph, { direction: "end", size: glyph[carouselRecipe.sizes.medium.controlIcon], color: chevronColor }) })] })] });
}
//# sourceMappingURL=carousel.js.map