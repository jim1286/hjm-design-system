"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { resolveSceneScript, sceneBeatsBetween, scriptedSceneRecipe } from "@hjmds/design-contracts/components/scripted-scene";
import { layer } from "@hjmds/design-contracts/foundations";
import { Component, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { HjmPortal, useModalFocus } from "./modal.js";
import { useHjmTheme } from "./provider.js";
export { sceneBump, sceneOvershoot, sceneSeg } from "@hjmds/design-contracts/components/scripted-scene";
/**
 * Draws one part of a scene, Web's counterpart of Native's `useAnimatedStyle`: set `transform` and `opacity` on a ref. Runs
 * after every render as well, so a part that mounts late or renders again is drawn at the clock's present time.
 */
export function useSceneFrame({ t, leave, onFrame }, draw) {
    const latest = useRef(draw);
    useLayoutEffect(() => { latest.current = draw; draw(t.value, leave.value); });
    useLayoutEffect(() => onFrame(() => latest.current(t.value, leave.value)), [leave, onFrame, t]);
}
/**
 * The clock of a moment played once (beta), on requestAnimationFrame. `ScriptedScene` adds the placement, the press to skip
 * and the announcement; use the hook alone when the scene is part of a screen that owns those.
 */
export function useSceneClock({ durationMs, beats, active = true, leaveMs = 0, holdMs = scriptedSceneRecipe.holdMs, onCue, reducedCue, onDone, }) {
    const { environment } = useHjmTheme();
    const [scene] = useState(() => {
        const script = resolveSceneScript({ durationMs, beats });
        const reduced = environment.reducedMotion;
        const draws = new Set();
        return {
            script, reduced, draws, t: { value: reduced ? script.durationMs : 0 }, leave: { value: 0 },
            onFrame: (draw) => { draws.add(draw); return () => { draws.delete(draw); }; },
        };
    });
    const latest = useRef({ onCue, onDone });
    latest.current = { onCue, onDone };
    const state = useRef({ left: false, done: false, cued: false, passed: -1, leaveTime: 0 });
    const [leaving, setLeaving] = useState(false);
    const [visible, setVisible] = useState(true);
    const done = useCallback(() => {
        if (state.current.done)
            return;
        state.current.done = true;
        latest.current.onDone?.();
    }, []);
    const skip = useCallback(() => {
        if (state.current.left)
            return;
        state.current.left = true;
        setLeaving(true);
        if (scene.reduced || leaveMs <= 0)
            done();
    }, [done, leaveMs, scene]);
    useEffect(() => {
        const change = () => setVisible(!document.hidden);
        change();
        document.addEventListener("visibilitychange", change);
        return () => document.removeEventListener("visibilitychange", change);
    }, []);
    const running = visible && (active || leaving);
    useEffect(() => {
        if (!running)
            return;
        const now = state.current;
        if (scene.reduced) {
            if (now.left)
                return;
            if (!now.cued) {
                now.cued = true;
                if (reducedCue !== undefined)
                    latest.current.onCue?.(reducedCue);
            }
            const timer = setTimeout(skip, holdMs);
            return () => clearTimeout(timer);
        }
        const { script, t, leave, draws } = scene;
        let stopped = false, request = 0, before;
        const step = (time) => {
            // The first frame after a pause adds nothing, so the clock goes on from where it stood.
            const passed = before === undefined ? 0 : time - before;
            before = time;
            t.value = Math.min(script.durationMs, t.value + passed);
            const going = now.left && now.leaveTime < leaveMs;
            if (going) {
                now.leaveTime = Math.min(leaveMs, now.leaveTime + passed);
                leave.value = (now.leaveTime / leaveMs) ** 2;
            }
            for (const draw of [...draws])
                draw();
            if (!now.left) {
                const names = sceneBeatsBetween(script, now.passed, t.value);
                now.passed = t.value;
                for (const name of names)
                    if (!now.left)
                        latest.current.onCue?.(name);
                if (t.value >= script.durationMs)
                    skip();
            }
            if (going && now.leaveTime >= leaveMs)
                done();
            if (!stopped && (t.value < script.durationMs || (now.left && now.leaveTime < leaveMs)))
                request = requestAnimationFrame(step);
        };
        request = requestAnimationFrame(step);
        return () => { stopped = true; cancelAnimationFrame(request); };
        // `reducedCue` and `holdMs` are read at the start; a new value must not restart the hold.
    }, [done, leaveMs, running, scene, skip]);
    return useMemo(() => ({ t: scene.t, leave: scene.leave, reduced: scene.reduced, onFrame: scene.onFrame, skip, leaving }), [leaving, scene, skip]);
}
/**
 * ScriptedScene (beta): a moment of the product played once, such as a pass being printed or a letter opened. HJM keeps the
 * clock, the cues, the press to skip, the way out, reduced motion and the announcement; the product draws everything.
 */
export function ScriptedScene(props) {
    // The portal mounts after hydration, and the clock inside it with it.
    return (props.placement ?? "overlay") === "overlay" ? _jsx(HjmPortal, { children: _jsx(Stage, { ...props, overlay: true }) }) : _jsx(Stage, { ...props, overlay: false });
}
const fill = { position: "absolute", inset: 0 };
function Stage({ overlay, placement: _placement, announcement, skipLabel, ground, beforeReveal, children, layoutStyle, onDone, ...clock }) {
    const shell = useRef(null);
    const fading = useRef(null);
    const [gone, setGone] = useState(false);
    const [said, setSaid] = useState("");
    const latest = useRef({ beforeReveal, onDone });
    latest.current = { beforeReveal, onDone };
    const coverMs = useRef(scriptedSceneRecipe.coverMs);
    const finish = useCallback(() => { setGone(true); latest.current.onDone?.(); }, []);
    const reveal = useCallback(() => {
        const node = shell.current;
        if (!overlay || !node || document.hidden || typeof node.animate !== "function") {
            finish();
            return;
        }
        // From the opacity of the moment: a scene skipped while it still fades in does not flash.
        const from = getComputedStyle(node).opacity;
        fading.current?.cancel();
        const fade = node.animate({ opacity: [from, "0"] }, { duration: coverMs.current, fill: "forwards" });
        fading.current = fade;
        fade.onfinish = finish;
    }, [finish, overlay]);
    const left = useCallback(() => {
        const wait = latest.current.beforeReveal;
        if (!wait) {
            reveal();
            return;
        }
        let resumed = false;
        wait(() => { if (!resumed) {
            resumed = true;
            reveal();
        } });
    }, [reveal]);
    const { skip, t, leave, reduced, onFrame } = useSceneClock({ ...clock, onDone: left });
    coverMs.current = reduced ? scriptedSceneRecipe.reducedCoverMs : scriptedSceneRecipe.coverMs;
    const pictureClock = useMemo(() => ({ t, leave, reduced, onFrame }), [t, leave, reduced, onFrame]);
    useLayoutEffect(() => {
        const node = shell.current;
        if (overlay && node && !document.hidden && typeof node.animate === "function")
            fading.current = node.animate({ opacity: ["0", "1"] }, { duration: coverMs.current });
        return () => fading.current?.cancel();
    }, [overlay]);
    // An overlay is read through its focus. A live region speaks only what changes after it has mounted.
    useEffect(() => { if (!overlay)
        setSaid(announcement); }, [announcement, overlay]);
    const skippable = skipLabel !== undefined;
    useModalFocus({ active: overlay && !gone, contentRef: shell, onEscape: () => { if (skippable)
            skip(); } });
    if (overlay && gone)
        return null;
    return (_jsxs("div", { ref: shell, ...(overlay ? { role: "dialog", "aria-modal": true, "aria-label": announcement, tabIndex: -1 } : {}), style: overlay ? { position: "fixed", inset: 0, zIndex: layer.modal, outline: "none" } : { position: "relative", ...layoutStyle }, children: [overlay && ground !== undefined ? _jsx("div", { "aria-hidden": true, style: { ...fill, background: ground } }) : null, _jsx("div", { "aria-hidden": true, style: { pointerEvents: "none", ...(overlay ? { ...fill, display: "grid", placeItems: "center", overflow: "hidden" } : {}) }, children: _jsx(PictureBoundary, { onFail: skip, children: _jsx(Picture, { draw: children, clock: pictureClock }) }) }), skippable && !gone ? (_jsx("button", { type: "button", "aria-label": skipLabel, onClick: skip, style: { ...fill, margin: 0, padding: 0, border: 0, background: "transparent", cursor: "pointer", outlineOffset: "calc(-1 * var(--hjm-focus-width))" } })) : null, overlay ? null : _jsx("span", { className: "hjm-visually-hidden", role: "status", children: said })] }));
}
function Picture({ draw, clock }) {
    return _jsx(_Fragment, { children: draw(clock) });
}
/** A picture that throws costs the moment, not the page under it: the scene leaves and `onDone` still comes. */
class PictureBoundary extends Component {
    state = { failed: false };
    static getDerivedStateFromError() { return { failed: true }; }
    componentDidCatch() { this.props.onFail(); }
    render() { return this.state.failed ? null : this.props.children; }
}
//# sourceMappingURL=scripted-scene.js.map