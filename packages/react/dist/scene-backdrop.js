"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { advanceSceneTime, sceneBackdropRecipe, sceneFrameDue } from "@hjmds/design-contracts/components/scene-backdrop";
import { Component, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useHjmTheme } from "./provider.js";
/** SceneBackdrop (beta): the product's slow scene behind content. One a screen. The named scenes are Native only. */
export function SceneBackdrop({ children, className, layoutStyle, ...layer }) {
    const { palette } = useHjmTheme();
    return _jsxs("div", { className: className, "data-hjm-scene-backdrop": "", style: { ...layoutStyle, position: "relative", isolation: "isolate", overflow: "hidden", background: palette.theme.bg }, children: [_jsx(SceneLayer, { ...layer }), children] });
}
function createSceneTime(start) {
    let seconds = start;
    const draws = new Set();
    const time = {
        get value() { return seconds; },
        onChange: (draw) => { draws.add(draw); draw(seconds); return () => { draws.delete(draw); }; },
    };
    return { time, set: (next) => { seconds = next; for (const draw of draws)
            draw(next); } };
}
function SceneLayer({ renderScene, sceneKey, visible = true, paused = false, lowPower = false, stillTime = sceneBackdropRecipe.stillTime, frameIntervalMs = 0, resolutionScale = 1, accessibilityLabel }) {
    const { environment } = useHjmTheme();
    const host = useRef(null);
    const [clock] = useState(() => createSceneTime(stillTime));
    const [size, setSize] = useState({ width: 0, height: 0 });
    const [seen, setSeen] = useState(false);
    const [pageVisible, setPageVisible] = useState(false);
    useEffect(() => {
        const node = host.current;
        if (!node)
            return;
        const measure = () => setSize((now) => now.width === node.clientWidth && now.height === node.clientHeight ? now : { width: node.clientWidth, height: node.clientHeight });
        const page = () => setPageVisible(!document.hidden);
        measure();
        page();
        const resize = new ResizeObserver(measure);
        resize.observe(node);
        const intersection = new IntersectionObserver((entries) => setSeen(entries.at(-1)?.isIntersecting ?? false));
        intersection.observe(node);
        document.addEventListener("visibilitychange", page);
        return () => { resize.disconnect(); intersection.disconnect(); document.removeEventListener("visibilitychange", page); };
    }, []);
    const reduced = environment.reducedMotion;
    const moving = visible && !paused && !lowPower && seen && pageVisible && !reduced;
    useEffect(() => {
        if (!moving)
            return;
        let last = performance.now();
        let frame = requestAnimationFrame(function step(now) {
            const passed = now - last;
            if (sceneFrameDue(passed, frameIntervalMs)) {
                last = now;
                clock.set(advanceSceneTime(clock.time.value, passed, frameIntervalMs));
            }
            // Asked for last: a scene that throws while drawing stops here instead of throwing on every frame.
            frame = requestAnimationFrame(step);
        });
        return () => cancelAnimationFrame(frame);
    }, [clock, frameIntervalMs, moving]);
    const named = accessibilityLabel !== undefined && accessibilityLabel.trim() !== "";
    return _jsx("div", { ref: host, ...(named ? { role: "img", "aria-label": accessibilityLabel } : { "aria-hidden": true }), 
        // Under the content without wrapping it: the root isolates, so -1 stays above its ground.
        style: { position: "absolute", inset: 0, zIndex: -1, pointerEvents: "none" }, children: size.width === 0 || size.height === 0 ? null
            : _jsx(ProductScene, { render: renderScene, sceneKey: sceneKey, resolutionScale: resolutionScale, reduced: reduced, clock: { time: clock.time, moving, size } }) });
}
/** A scene that cannot be drawn costs the picture, not the product's content. */
class SceneBoundary extends Component {
    state = { failed: false };
    static getDerivedStateFromError() { return { failed: true }; }
    render() { return this.state.failed ? null : this.props.children; }
}
/** A new `sceneKey` fades the next scene in over the last, which stays solid beneath it: fading both would show the ground. */
function ProductScene({ render, sceneKey, resolutionScale, reduced, clock }) {
    const last = useRef(render);
    const [shown, setShown] = useState({ key: sceneKey, serial: 0, fades: false, leaving: null });
    if (shown.key !== sceneKey)
        setShown({ key: sceneKey, serial: shown.serial + 1, fades: !reduced,
            leaving: reduced ? null : { serial: shown.serial, fades: shown.fades, render: last.current } });
    useEffect(() => { last.current = render; });
    const settle = useCallback((serial) => setShown((now) => now.serial === serial ? { ...now, leaving: null } : now), []);
    const size = { width: clock.size.width / resolutionScale, height: clock.size.height / resolutionScale };
    const layers = [...(shown.leaving ? [shown.leaving] : []), { serial: shown.serial, fades: shown.fades, render }];
    return _jsx(_Fragment, { children: layers.map((layer) => _jsx(SceneFade, { serial: layer.serial, fades: layer.fades, onShown: settle, children: _jsx(SceneBoundary, { children: _jsx("div", { style: { position: "absolute", top: 0, left: 0, ...size, transformOrigin: "0 0", transform: resolutionScale === 1 ? undefined : `scale(${resolutionScale})` }, children: _jsx(Drawing, { render: layer.render, clock: { ...clock, size } }) }) }) }, layer.serial)) });
}
// Called from a component of its own, so that the boundary above catches what the product throws.
function Drawing({ render, clock }) { return _jsx(_Fragment, { children: render(clock) }); }
function SceneFade({ serial, fades, onShown, children }) {
    const layer = useRef(null);
    useLayoutEffect(() => {
        if (!fades || !layer.current)
            return;
        if (typeof layer.current.animate !== "function") {
            onShown(serial);
            return;
        }
        const fade = layer.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: sceneBackdropRecipe.crossfade, easing: "ease-in-out" });
        fade.onfinish = () => onShown(serial);
        return () => { fade.onfinish = null; fade.cancel(); };
    }, [fades, onShown, serial]);
    return _jsx("div", { ref: layer, style: { position: "absolute", inset: 0 }, children: children });
}
//# sourceMappingURL=scene-backdrop.js.map