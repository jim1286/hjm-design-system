"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useLayoutEffect, useRef, useState, forwardRef } from "react";
import { carouselRecipe, resolveCarouselDescriptor, getCarouselNavigationTarget, isCarouselAutoplayActive, resolvePageIndicator, getPageIndicatorTarget, resolveCarouselDragAxis, resolveCarouselDragOffset, resolveCarouselRelease, } from "@hjmds/design-contracts/components/carousel";
import { Button, IconButton } from "./actions.js";
import { Icon } from "./supplemental-display.js";
import { isLargeTextScale } from "@hjmds/design-contracts/components/design-system-provider";
import { sampleSpring, spring, springSettleDuration } from "@hjmds/design-contracts/foundations";
import { createVelocityTracker } from "./internal/motion.js";
import { assignRef, classNames, useControllableState } from "./internal.js";
import { useOptionalHjmTheme } from "./provider.js";
/** The dot buttons shared by Carousel and PageIndicator, so both rows keep one markup and one recipe. */
function PageDots({ dots, onSelect, dotClassName, keys }) {
    return _jsx(_Fragment, { children: dots.map((dot) => _jsx("button", { type: "button", "aria-label": dot.accessibleName, "aria-disabled": dot.current, "data-current": dot.current, className: dotClassName, onClick: () => onSelect(dot.index), children: _jsx("span", { "aria-hidden": "true", style: dot.scale === 1 ? undefined : { transform: `scale(${dot.scale})` } }) }, keys?.[dot.index] ?? dot.index)) });
}
/**
 * Carousel's position dots for a product-owned pager (scroll-snap row, virtualized pager). Arrow keys on a dot move
 * one page in reading direction, as in Carousel's controls.
 */
export const PageIndicator = forwardRef(function PageIndicator({ label, count, currentIndex, maxVisibleDots, interactive = true, density = "comfortable", onCurrentIndexChange, composeAccessibleName, className, onKeyDown, onFocusCapture, layoutStyle, ...props }, ref) {
    const theme = useOptionalHjmTheme();
    const host = useRef(null);
    const lastFocused = useRef(null);
    useLayoutEffect(() => {
        // Moving the bounded window can remove the focused dot. Recover within the same control only when
        // removal left focus on body; a user who moved elsewhere keeps that focus.
        if (interactive && lastFocused.current && !lastFocused.current.isConnected && document.activeElement === document.body) {
            host.current?.querySelector('.hjm-page-indicator__dot[data-current="true"]')?.focus();
        }
    }, [interactive, count, currentIndex, maxVisibleDots]);
    if (!label.trim())
        throw new TypeError("PageIndicator label must not be empty");
    const descriptor = { count, currentIndex, ...(maxVisibleDots === undefined ? {} : { maxVisibleDots }) };
    const dots = resolvePageIndicator(descriptor, composeAccessibleName);
    const current = dots.find(dot => dot.current);
    return _jsx("div", { ...props, ref: node => { host.current = node; assignRef(ref, node); }, style: { ...props.style, ...layoutStyle }, role: interactive ? "group" : "img", "aria-label": interactive ? label : current.accessibleName, "data-interactive": interactive, "data-density": density, className: classNames("hjm-page-indicator", className), onFocusCapture: event => {
            lastFocused.current = event.target instanceof HTMLElement ? event.target : null;
            onFocusCapture?.(event);
        }, onKeyDown: (event) => {
            onKeyDown?.(event);
            if (!interactive || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey)
                return;
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight")
                return;
            event.preventDefault();
            onCurrentIndexChange(getPageIndicatorTarget(descriptor, (event.key === "ArrowRight") !== (theme?.environment.direction === "rtl") ? "next" : "previous"));
        }, children: interactive ? _jsx(PageDots, { dots: dots, onSelect: onCurrentIndexChange, dotClassName: "hjm-page-indicator__dot" })
            : dots.map(dot => _jsx("span", { "aria-hidden": "true", "data-current": dot.current, className: "hjm-page-indicator__marker", children: _jsx("span", { style: dot.scale === 1 ? undefined : { transform: `scale(${dot.scale})` } }) }, dot.index)) });
});
/**
 * A drag belongs to this carousel's slides unless a carousel inside a slide, a portal or something that is dragged itself
 * got it. Content that handles a horizontal drag keeps the browser from panning that way with `touch-action`, so its own
 * declaration tells (color area, splitter, chart, drawing canvas, a product's map); native controls declare nothing.
 */
function ownsSwipe(track, target) {
    if (!(target instanceof Element) || target.closest(".hjm-carousel__track") !== track ||
        target.closest('input, textarea, select, [contenteditable="true"], [role="slider"], video[controls], audio[controls]') !== null)
        return false;
    const slide = target.closest(".hjm-carousel__slide");
    for (let node = target; node && node !== slide && node !== track; node = node.parentElement) {
        const action = getComputedStyle(node).touchAction;
        if (action !== "auto" && action !== "manipulation" && !/pan-(x|left|right)/.test(action))
            return false;
    }
    return true;
}
/** Horizontal place of a slide on screen, px from the track: the finger's or the spring's, whichever moves it now. */
function slideOffset(slide) {
    return new DOMMatrixReadOnly(getComputedStyle(slide).transform).m41;
}
/** The transform that puts a slide `offset` px from its own place, which is the track for the current one. */
function slideTransform(slide, offset) {
    const beside = slide.dataset.beside;
    return `translateX(${beside === undefined ? `${offset}px` : `calc(${beside === "left" ? "-100%" : "100%"} + ${offset}px)`})`;
}
/** The slides on screen: the current one and, while it moves, its neighbours. */
function drawnSlides(track) {
    return Array.from(track.children).filter((slide) => slide.dataset.inert === undefined || slide.dataset.beside !== undefined);
}
/** Finite keyed cards. Hidden slides stay mounted but cannot receive focus. */
export const Carousel = forwardRef(function Carousel({ label, slides, renderSlide, composeAccessibleName, labels, autoplay, currentKey, defaultCurrentKey, onCurrentKeyChange, className, onFocusCapture, onMouseEnter, onMouseLeave, onKeyDown, layoutStyle, swipeEnabled = true, slideMaxHeight, reserveHeight = false, indicator, ...props }, ref) {
    const theme = useOptionalHjmTheme();
    const [storedCurrent, setCurrent] = useControllableState({
        ...(currentKey === undefined ? {} : { value: currentKey }),
        defaultValue: defaultCurrentKey ?? slides[0]?.id ?? "",
        ...(onCurrentKeyChange === undefined ? {} : { onChange: onCurrentKeyChange }),
    });
    const previousIndex = useRef(null);
    const host = useRef(null);
    const lastFocused = useRef(null);
    // A host can delete the current uncontrolled slide after mount. Keep its place
    // in the collection (or the new last slide); explicit invalid keys still fail validation.
    const recovering = currentKey === undefined && previousIndex.current !== null && !slides.some(slide => slide.id === storedCurrent);
    const current = recovering ? slides[Math.min(previousIndex.current, slides.length - 1)]?.id ?? storedCurrent : storedCurrent;
    useLayoutEffect(() => {
        previousIndex.current = slides.findIndex(slide => slide.id === current);
        if (recovering)
            setCurrent(current);
        // A removed dot/card can strand focus on body; retained controls keep their focus. A dot also goes when the bounded
        // window (`indicator.maxVisibleDots`) moves past it.
        const lost = lastFocused.current;
        if (lost && !lost.isConnected && (recovering || lost.classList.contains("hjm-carousel__dot")) && document.activeElement === document.body) {
            host.current?.querySelector('.hjm-carousel__dot[data-current="true"]')?.focus();
        }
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
    const [hovered, setHovered] = useState(false);
    const [hidden, setHidden] = useState(false);
    const pointerRotation = useRef(null);
    const swipe = useRef(null);
    const trackRef = useRef(null);
    /** Dragged or still settling: the neighbours are drawn and the track clips them. */
    const [moving, setMoving] = useState(false);
    const [releases, setReleases] = useState(0);
    const releaseVelocity = useRef(0);
    const dragOffset = useRef(0);
    const settling = useRef([]);
    /** A horizontal drag is not a press: the click some browsers still send for it belongs to nothing. */
    const dragged = useRef(false);
    const last = current === slides.at(-1).id;
    const playing = isCarouselAutoplayActive(autoplay, {
        reducedMotion: theme?.environment.reducedMotion ?? false,
        paused: !rotating || hovered || hidden || last,
    });
    useEffect(() => {
        const update = () => setHidden(document.hidden);
        update();
        document.addEventListener("visibilitychange", update);
        return () => document.removeEventListener("visibilitychange", update);
    }, []);
    useEffect(() => {
        if (!playing || !autoplay)
            return;
        const timer = setTimeout(() => setCurrent(getCarouselNavigationTarget(descriptor, "next")), autoplay.intervalMs);
        return () => clearTimeout(timer);
    }, [playing, autoplay?.intervalMs, current, slides, setCurrent]);
    function select(key) { setRotating(false); if (key !== current)
        setCurrent(key); }
    function move(intent) { select(getCarouselNavigationTarget(descriptor, intent)); }
    const sign = theme?.environment.direction === "rtl" ? -1 : 1;
    const currentIndex = slides.findIndex((slide) => slide.id === current);
    const ends = { hasPrevious: currentIndex > 0, hasNext: !last };
    function follow() {
        const track = trackRef.current;
        if (!track)
            return;
        const drawn = drawnSlides(track);
        for (const slide of Array.from(track.children)) {
            if (drawn.includes(slide))
                slide.style.transform = slideTransform(slide, dragOffset.current);
            else
                slide.style.removeProperty("transform");
        }
    }
    // Runs in the commit that turned the page, before it is painted. The slide that became current is still where the finger
    // left it, so its own place on screen is where the spring starts; a slide the owner kept goes back the same way.
    useLayoutEffect(() => {
        const track = trackRef.current;
        if (!track || !moving)
            return;
        if (swipe.current?.held) {
            follow();
            return;
        }
        const drawn = drawnSlides(track);
        const from = slideOffset(drawn.find((slide) => slide.dataset.inert === undefined));
        const velocity = releaseVelocity.current;
        releaseVelocity.current = 0;
        for (const animation of settling.current)
            animation.cancel();
        for (const slide of Array.from(track.children))
            slide.style.removeProperty("transform");
        if (from === 0) {
            settling.current = [];
            setMoving(false);
            return;
        }
        const settle = spring[carouselRecipe.drag.settleSpring];
        const duration = springSettleDuration(settle);
        const frames = 24;
        const offsets = Array.from({ length: frames + 1 }, (_, index) => index === frames ? 0 : sampleSpring(settle, { from, to: 0, velocity }, (duration * index) / frames));
        const animations = drawn.map((slide) => slide.animate(offsets.map((offset) => ({ transform: slideTransform(slide, offset) })), { duration, easing: "linear" }));
        settling.current = animations;
        animations[0].finished.then(() => { if (settling.current === animations) {
            settling.current = [];
            setMoving(false);
        } }, () => undefined);
    }, [moving, releases, current]);
    useEffect(() => () => { for (const animation of settling.current)
        animation.cancel(); }, []);
    /** Ends the drag. `velocity` is the finger's in px/ms; a drag the browser or a second finger took away turns nothing. */
    function letGo(x, velocity, turns) {
        const drag = swipe.current;
        swipe.current = null;
        if (!drag?.held)
            return;
        const { from, size, tracked } = drag.held;
        const shift = turns ? resolveCarouselRelease({ ...ends, size, distance: (from + x - drag.x) * sign, velocity: velocity * 1000 * sign, reducedMotion: !tracked }) : 0;
        if (tracked) {
            releaseVelocity.current = velocity;
            setReleases((count) => count + 1);
        }
        if (shift !== 0)
            move(shift === 1 ? "next" : "previous");
    }
    // Touch only: a mouse drag selects text. `touch-action: pan-y` leaves vertical scrolling to the browser, which then
    // cancels this pointer.
    const swipeHandlers = {
        onPointerDown(event) {
            dragged.current = false;
            letGo(0, 0, false);
            if (event.pointerType !== "touch" || !ownsSwipe(event.currentTarget, event.target))
                return;
            setRotating(false);
            // A second finger is a pinch, not a swipe.
            if (!event.isPrimary)
                return;
            const velocity = createVelocityTracker();
            velocity.add(event.clientX, event.timeStamp);
            swipe.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, held: null, velocity };
        },
        onPointerMove(event) {
            const drag = swipe.current;
            if (drag?.pointerId !== event.pointerId)
                return;
            drag.velocity.add(event.clientX, event.timeStamp);
            if (!drag.held) {
                const dx = event.clientX - drag.x;
                const axis = resolveCarouselDragAxis(dx, event.clientY - drag.y);
                // Decided once: a finger that set out to scroll the page cannot turn a slide later.
                if (axis === "vertical")
                    swipe.current = null;
                if (axis !== "horizontal")
                    return;
                dragged.current = true;
                const tracked = !(theme?.environment.reducedMotion ?? false);
                // Caught while settling, the slides go on from where they are. They start under the finger, not a lock distance late.
                const currentSlide = drawnSlides(event.currentTarget).find((slide) => slide.dataset.inert === undefined);
                drag.held = { from: moving ? slideOffset(currentSlide) : 0, size: event.currentTarget.clientWidth, tracked };
                if (tracked) {
                    drag.x += Math.sign(dx) * carouselRecipe.drag.lockDistance;
                    for (const animation of settling.current)
                        animation.cancel();
                    settling.current = [];
                    setMoving(true);
                }
            }
            const { from, size, tracked } = drag.held;
            if (!tracked)
                return;
            dragOffset.current = sign * resolveCarouselDragOffset({ ...ends, size, distance: (from + event.clientX - drag.x) * sign });
            follow();
        },
        onPointerUp(event) {
            const drag = swipe.current;
            if (drag?.pointerId === event.pointerId)
                letGo(event.clientX, drag.velocity.velocity(event.timeStamp), true);
        },
        onPointerCancel() { letGo(0, 0, false); },
        onClickCapture(event) {
            // `detail` is 0 for a click from the keyboard, which a past drag must not swallow.
            if (!dragged.current || event.detail === 0)
                return;
            dragged.current = false;
            event.preventDefault();
            event.stopPropagation();
        },
    };
    const rotationRequested = rotating && !last && !theme?.environment.reducedMotion;
    return _jsxs("div", { ...props, style: { ...props.style, ...layoutStyle }, ref: node => { host.current = node; assignRef(ref, node); }, role: "region", "aria-label": label, "aria-roledescription": "carousel", className: classNames("hjm-carousel", className), "data-large-text": isLargeTextScale(theme?.environment.textScale ?? 1), onFocusCapture: (event) => {
            lastFocused.current = event.target instanceof HTMLElement ? event.target : null;
            // APG: leaving focus must not silently restart rotation. Explicit resume is required.
            if (!event.currentTarget.contains(event.relatedTarget))
                setRotating(false);
            onFocusCapture?.(event);
        }, onMouseEnter: (event) => { setHovered(true); onMouseEnter?.(event); }, onMouseLeave: (event) => { setHovered(false); onMouseLeave?.(event); }, onKeyDown: (event) => {
            onKeyDown?.(event);
            if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey)
                return;
            // Do not steal editing/navigation keys from links, inputs or widgets inside a card.
            if (!(event.target instanceof Element) || !event.target.closest("[data-carousel-controls]"))
                return;
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight")
                return;
            event.preventDefault();
            move((event.key === "ArrowRight") !== (theme?.environment.direction === "rtl") ? "next" : "previous");
        }, children: [autoplay && pause && resume ? _jsx(Button, { tone: "ghost", className: "hjm-carousel__rotation", disabled: theme?.environment.reducedMotion, onPointerDown: () => { pointerRotation.current = !rotationRequested; }, onPointerCancel: () => { pointerRotation.current = null; }, onClick: (event) => {
                    // An abandoned pointer gesture must not override a later keyboard activation.
                    const next = event.detail > 0 ? pointerRotation.current ?? !rotationRequested : !rotationRequested;
                    pointerRotation.current = null;
                    if (next && last)
                        setCurrent(slides[0].id);
                    setRotating(next);
                }, children: rotationRequested ? pause : resume }) : null, _jsx("div", { ref: trackRef, className: "hjm-carousel__track", "data-moving": moving || undefined, "data-reserve-height": reserveHeight || undefined, "data-swipe": swipeEnabled || undefined, ...(swipeEnabled ? swipeHandlers : {}), "aria-live": playing ? "off" : "polite", "aria-atomic": false, children: resolved.map((slide, index) => {
                    const beside = moving && Math.abs(index - currentIndex) === 1 ? (index - currentIndex) * sign < 0 ? "left" : "right" : undefined;
                    return _jsx("div", { className: "hjm-carousel__slide", role: "group", "data-beside": beside, "aria-roledescription": "slide", "aria-label": slide.accessibleName, hidden: slide.inert && !reserveHeight && beside === undefined, "data-inert": slide.inert || undefined, inert: slide.inert, tabIndex: slideMaxHeight === undefined ? undefined : 0, style: slideMaxHeight === undefined ? undefined : { maxHeight: slideMaxHeight, overflowY: "auto" }, children: renderSlide(slide) }, slide.id);
                }) }), _jsxs("div", { className: "hjm-carousel__controls", "data-carousel-controls": true, role: "group", "aria-label": labels.navigation, children: [_jsx(IconButton, { label: labels.previous, tone: "ghost", "aria-disabled": current === slides[0].id, onClick: () => move("previous"), children: _jsx(Icon, { name: "chevronStart" }) }), _jsx("div", { className: "hjm-carousel__dots", "data-density": indicator?.density, children: _jsx(PageDots, { dotClassName: "hjm-carousel__dot", keys: slides.map((slide) => slide.id), onSelect: (index) => select(slides[index].id), dots: resolvePageIndicator({ count: slides.length, currentIndex: resolved.findIndex((slide) => slide.current),
                                ...(indicator?.maxVisibleDots === undefined ? {} : { maxVisibleDots: indicator.maxVisibleDots }) }, ({ position }) => resolved[position - 1].accessibleName) }) }), _jsx(IconButton, { label: labels.next, tone: "ghost", "aria-disabled": last, onClick: () => move("next"), children: _jsx(Icon, { name: "chevronEnd" }) })] })] });
});
//# sourceMappingURL=carousel.js.map