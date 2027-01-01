"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { resolveCarouselDescriptor, getCarouselNavigationTarget } from "@hjmds/design-contracts/components/carousel";
import { IconButton } from "./actions.js";
import { Icon } from "./supplemental-display.js";
import { Text } from "./layout.js";
import { useHjmTheme } from "./provider.js";
/**
 * @deprecated Use `Carousel` from `@hjmds/react/carousel`: since 2027-01-01 it follows the finger itself, without an optional
 * peer. Retained until the next major API cleanup.
 */
export function CarouselMotion(props) {
    const descriptor = { slides: props.slides, currentKey: props.currentKey };
    // Share finite keyed selection and names with Carousel; the optional peer owns
    // only swipe/motion. No autoplay is implied by this controlled presentation.
    const resolved = resolveCarouselDescriptor(descriptor, {
        composeAccessibleName: props.composeAccessibleName ?? ((info) => info.label),
    });
    const index = resolved.findIndex(slide => slide.current);
    if (![props.label, props.previousLabel, props.nextLabel].every(label => label.trim())) {
        throw new TypeError("CarouselMotion labels must not be empty");
    }
    const { environment } = useHjmTheme();
    // Embla deep-compares options and reInits on change; a live startIndex restarted the engine at the target on
    // every selection, so navigation snapped instead of animating (2026-09-30 review). Only the first index seeds it.
    const [startIndex] = useState(index);
    const [viewport, api] = useEmblaCarousel({ loop: false, direction: environment.direction, startIndex,
        // HJM owns selection; upstream focus scrolling must not independently change slides.
        // Embla's default 25 is a physics duration factor, not an HJM millisecond token.
        watchFocus: false, duration: environment.reducedMotion ? 0 : 25 });
    const latest = useRef(props);
    latest.current = props;
    const latestIndex = useRef(index);
    latestIndex.current = index;
    const syncing = useRef(false);
    useEffect(() => {
        if (!api)
            return;
        const select = () => {
            const current = latest.current;
            const item = current.slides[api.selectedScrollSnap()];
            if (!syncing.current && item && item.id !== current.currentKey)
                current.onCurrentKeyChange(item.id);
        };
        // A zero-width/modal viewport can collapse snaps before its first measurement.
        // Re-measurement must restore the controlled key, not retain that collapsed engine index.
        const reInit = () => {
            syncing.current = true;
            api.scrollTo(latestIndex.current, true);
            syncing.current = false;
        };
        api.on("select", select).on("reInit", reInit);
        return () => { api.off("select", select).off("reInit", reInit); };
    }, [api]);
    useEffect(() => { syncing.current = true; api?.scrollTo(index, environment.reducedMotion); syncing.current = false; }, [api, index, environment.reducedMotion]);
    return _jsxs("section", { "aria-label": props.label, "aria-roledescription": "carousel", style: props.layoutStyle, children: [_jsx("div", { ref: viewport, style: { overflow: "hidden", paddingBlock: "var(--hjm-space-xs) var(--hjm-space-md)", marginBlock: "calc(-1 * var(--hjm-space-xs)) calc(-1 * var(--hjm-space-md))" }, children: _jsx("div", { style: { display: "flex", touchAction: "pan-y pinch-zoom" }, children: props.slides.map((slide, i) => _jsx("div", { role: "group", "aria-roledescription": "slide", "aria-label": resolved[i].accessibleName, "aria-hidden": resolved[i].inert, inert: resolved[i].inert, style: { flex: "0 0 100%", minWidth: 0 }, children: props.renderSlide(slide) }, slide.id)) }) }), props.navigation === "counter" ? _jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" }, children: [_jsx(IconButton, { label: props.previousLabel, tone: "ghost", "aria-disabled": index === 0, onClick: () => props.onCurrentKeyChange(getCarouselNavigationTarget(descriptor, "previous")), children: _jsx(Icon, { name: "chevronStart" }) }), _jsxs(Text, { variant: "caption", "aria-live": "polite", children: [index + 1, "/", props.slides.length] }), _jsx(IconButton, { label: props.nextLabel, tone: "ghost", "aria-disabled": index === props.slides.length - 1, onClick: () => props.onCurrentKeyChange(getCarouselNavigationTarget(descriptor, "next")), children: _jsx(Icon, { name: "chevronEnd" }) })] }) : _jsxs("div", { style: { display: "flex", justifyContent: "flex-end", gap: "var(--hjm-space-xs)", marginBlockStart: "var(--hjm-space-sm)" }, children: [_jsx(IconButton, { label: props.previousLabel, tone: "ghost", "aria-disabled": index === 0, onClick: () => props.onCurrentKeyChange(getCarouselNavigationTarget(descriptor, "previous")), children: _jsx(Icon, { name: "chevronStart" }) }), _jsx(IconButton, { label: props.nextLabel, tone: "ghost", "aria-disabled": index === props.slides.length - 1, onClick: () => props.onCurrentKeyChange(getCarouselNavigationTarget(descriptor, "next")), children: _jsx(Icon, { name: "chevronEnd" }) })] })] });
}
//# sourceMappingURL=carousel-motion.js.map