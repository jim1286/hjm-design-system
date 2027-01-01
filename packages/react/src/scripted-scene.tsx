"use client";

import { resolveSceneScript, sceneBeatsBetween, scriptedSceneRecipe } from "@hjmds/design-contracts/components/scripted-scene";
import { layer } from "@hjmds/design-contracts/foundations";
import { Component, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { HjmPortal, useModalFocus } from "./modal.js";
import { useHjmTheme } from "./provider.js";

export { sceneBump, sceneOvershoot, sceneSeg } from "@hjmds/design-contracts/components/scripted-scene";

/** Read `value` inside `useSceneFrame`; React does not render again as it moves. */
export type SceneValue = Readonly<{ value: number }>;
export type SceneClock = Readonly<{
  /** Milliseconds since the scene began, linear. The scene owns every curve: `sceneSeg(t, from, to)`. */
  t: SceneValue;
  /** 0 to 1 while leaving, over `leaveMs`; stays 0 under reduced motion. */
  leave: SceneValue;
  /** The scene shows its settled picture: `t` stands at `durationMs`. Decided once, when the scene mounts. */
  reduced: boolean;
  /** Calls `draw` after every step of the clock. `useSceneFrame` is the usual way in. */
  onFrame: (draw: () => void) => () => void;
}>;
export type SceneControl = SceneClock & Readonly<{
  /** Leaves now. The beats still ahead are never cued. */
  skip: () => void;
  leaving: boolean;
}>;

/** Read once when the scene mounts, except the callbacks and `active`. Another playing is another `key`. */
export type SceneClockOptions<Beat extends string = string> = Readonly<{
  /** How long the clock runs, the time to read the last picture included. */
  durationMs: number;
  /** Named moments in ms. `onCue` hears each as the clock passes it. */
  beats?: { readonly [Name in Beat]: number };
  /** `false` holds the clock where it is. A hidden page always does. */
  active?: boolean;
  /** The scene's own way out (parts moving away) before it is over. Default 0. */
  leaveMs?: number;
  /** How long the settled picture stays under reduced motion. Default 1540. */
  holdMs?: number;
  /** A beat is passed: the product's sound or next step. At most once each; not for beats that were skipped. */
  onCue?: (beat: Beat) => void;
  /** The one beat still cued under reduced motion, at the start. */
  reducedCue?: NoInfer<Beat>;
  /** The scene is over, once. Not called when the scene is unmounted first. */
  onDone?: () => void;
}>;

/**
 * Draws one part of a scene, Web's counterpart of Native's `useAnimatedStyle`: set `transform` and `opacity` on a ref. Runs
 * after every render as well, so a part that mounts late or renders again is drawn at the clock's present time.
 */
export function useSceneFrame({ t, leave, onFrame }: SceneClock, draw: (t: number, leave: number) => void): void {
  const latest = useRef(draw);
  useLayoutEffect(() => { latest.current = draw; draw(t.value, leave.value); });
  useLayoutEffect(() => onFrame(() => latest.current(t.value, leave.value)), [leave, onFrame, t]);
}

/**
 * The clock of a moment played once (beta), on requestAnimationFrame. `ScriptedScene` adds the placement, the press to skip
 * and the announcement; use the hook alone when the scene is part of a screen that owns those.
 */
export function useSceneClock<Beat extends string = string>({
  durationMs, beats, active = true, leaveMs = 0, holdMs = scriptedSceneRecipe.holdMs, onCue, reducedCue, onDone,
}: SceneClockOptions<Beat>): SceneControl {
  const { environment } = useHjmTheme();
  const [scene] = useState(() => {
    const script = resolveSceneScript({ durationMs, beats });
    const reduced = environment.reducedMotion;
    const draws = new Set<() => void>();
    return {
      script, reduced, draws, t: { value: reduced ? script.durationMs : 0 }, leave: { value: 0 },
      onFrame: (draw: () => void) => { draws.add(draw); return () => { draws.delete(draw); }; },
    };
  });
  const latest = useRef({ onCue, onDone });
  latest.current = { onCue, onDone };
  const state = useRef({ left: false, done: false, cued: false, passed: -1, leaveTime: 0 });
  const [leaving, setLeaving] = useState(false);
  const [visible, setVisible] = useState(true);

  const done = useCallback(() => {
    if (state.current.done) return;
    state.current.done = true;
    latest.current.onDone?.();
  }, []);
  const skip = useCallback(() => {
    if (state.current.left) return;
    state.current.left = true;
    setLeaving(true);
    if (scene.reduced || leaveMs <= 0) done();
  }, [done, leaveMs, scene]);

  useEffect(() => {
    const change = () => setVisible(!document.hidden);
    change();
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);
  const running = visible && (active || leaving);
  useEffect(() => {
    if (!running) return;
    const now = state.current;
    if (scene.reduced) {
      if (now.left) return;
      if (!now.cued) {
        now.cued = true;
        if (reducedCue !== undefined) latest.current.onCue?.(reducedCue);
      }
      const timer = setTimeout(skip, holdMs);
      return () => clearTimeout(timer);
    }
    const { script, t, leave, draws } = scene;
    let stopped = false, request = 0, before: number | undefined;
    const step = (time: number) => {
      // The first frame after a pause adds nothing, so the clock goes on from where it stood.
      const passed = before === undefined ? 0 : time - before;
      before = time;
      t.value = Math.min(script.durationMs, t.value + passed);
      const going = now.left && now.leaveTime < leaveMs;
      if (going) {
        now.leaveTime = Math.min(leaveMs, now.leaveTime + passed);
        leave.value = (now.leaveTime / leaveMs) ** 2;
      }
      for (const draw of [...draws]) draw();
      if (!now.left) {
        const names = sceneBeatsBetween(script, now.passed, t.value);
        now.passed = t.value;
        for (const name of names) if (!now.left) latest.current.onCue?.(name as Beat);
        if (t.value >= script.durationMs) skip();
      }
      if (going && now.leaveTime >= leaveMs) done();
      if (!stopped && (t.value < script.durationMs || (now.left && now.leaveTime < leaveMs))) request = requestAnimationFrame(step);
    };
    request = requestAnimationFrame(step);
    return () => { stopped = true; cancelAnimationFrame(request); };
    // `reducedCue` and `holdMs` are read at the start; a new value must not restart the hold.
  }, [done, leaveMs, running, scene, skip]);

  return useMemo(() => ({ t: scene.t, leave: scene.leave, reduced: scene.reduced, onFrame: scene.onFrame, skip, leaving }), [leaving, scene, skip]);
}

export type ScriptedSceneProps<Beat extends string = string> = SceneClockOptions<Beat> & Readonly<{
  /** `overlay` covers the page; `inline` takes its place in the layout and keeps its last picture. */
  placement?: "overlay" | "inline";
  /** What happens, in one sentence, read once at the start. The picture itself is hidden from screen readers. */
  announcement: string;
  /** Name of the press that ends the scene early ("Close"); Escape does the same. Without it the scene cannot be skipped. */
  skipLabel?: string;
  /** Overlay only: colour behind the scene, a veil or a ground. It fades with the overlay. */
  ground?: string;
  /** Runs once the scene has left, with an overlay still covering the page below; `resume` uncovers it. Always call it. */
  beforeReveal?: (resume: () => void) => void;
  /** The picture. It takes no presses: the whole scene is the skip target. */
  children: (clock: SceneClock) => ReactNode;
  /** Inline only. Canonical layout-only placement. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/**
 * ScriptedScene (beta): a moment of the product played once, such as a pass being printed or a letter opened. HJM keeps the
 * clock, the cues, the press to skip, the way out, reduced motion and the announcement; the product draws everything.
 */
export function ScriptedScene<Beat extends string = string>(props: ScriptedSceneProps<Beat>) {
  // The portal mounts after hydration, and the clock inside it with it.
  return (props.placement ?? "overlay") === "overlay" ? <HjmPortal><Stage<Beat> {...props} overlay /></HjmPortal> : <Stage<Beat> {...props} overlay={false} />;
}

const fill = { position: "absolute", inset: 0 } as const satisfies CSSProperties;

function Stage<Beat extends string>({
  overlay, placement: _placement, announcement, skipLabel, ground, beforeReveal, children, layoutStyle, onDone, ...clock
}: ScriptedSceneProps<Beat> & Readonly<{ overlay: boolean }>) {
  const shell = useRef<HTMLDivElement>(null);
  const fading = useRef<Animation | null>(null);
  const [gone, setGone] = useState(false);
  const [said, setSaid] = useState("");
  const latest = useRef({ beforeReveal, onDone });
  latest.current = { beforeReveal, onDone };
  const coverMs = useRef<number>(scriptedSceneRecipe.coverMs);

  const finish = useCallback(() => { setGone(true); latest.current.onDone?.(); }, []);
  const reveal = useCallback(() => {
    const node = shell.current;
    if (!overlay || !node || document.hidden || typeof node.animate !== "function") { finish(); return; }
    // From the opacity of the moment: a scene skipped while it still fades in does not flash.
    const from = getComputedStyle(node).opacity;
    fading.current?.cancel();
    const fade = node.animate({ opacity: [from, "0"] }, { duration: coverMs.current, fill: "forwards" });
    fading.current = fade;
    fade.onfinish = finish;
  }, [finish, overlay]);
  const left = useCallback(() => {
    const wait = latest.current.beforeReveal;
    if (!wait) { reveal(); return; }
    let resumed = false;
    wait(() => { if (!resumed) { resumed = true; reveal(); } });
  }, [reveal]);
  const { skip, t, leave, reduced, onFrame } = useSceneClock<Beat>({ ...clock, onDone: left });
  coverMs.current = reduced ? scriptedSceneRecipe.reducedCoverMs : scriptedSceneRecipe.coverMs;
  const pictureClock = useMemo<SceneClock>(() => ({ t, leave, reduced, onFrame }), [t, leave, reduced, onFrame]);

  useLayoutEffect(() => {
    const node = shell.current;
    if (overlay && node && !document.hidden && typeof node.animate === "function") fading.current = node.animate({ opacity: ["0", "1"] }, { duration: coverMs.current });
    return () => fading.current?.cancel();
  }, [overlay]);
  // An overlay is read through its focus. A live region speaks only what changes after it has mounted.
  useEffect(() => { if (!overlay) setSaid(announcement); }, [announcement, overlay]);
  const skippable = skipLabel !== undefined;
  useModalFocus({ active: overlay && !gone, contentRef: shell, onEscape: () => { if (skippable) skip(); } });

  if (overlay && gone) return null;
  return (
    <div ref={shell} {...(overlay ? { role: "dialog", "aria-modal": true, "aria-label": announcement, tabIndex: -1 } : {})}
      style={overlay ? { position: "fixed", inset: 0, zIndex: layer.modal, outline: "none" } : { position: "relative", ...layoutStyle }}>
      {overlay && ground !== undefined ? <div aria-hidden style={{ ...fill, background: ground }} /> : null}
      <div aria-hidden style={{ pointerEvents: "none", ...(overlay ? { ...fill, display: "grid", placeItems: "center", overflow: "hidden" } : {}) }}>
        <PictureBoundary onFail={skip}><Picture draw={children} clock={pictureClock} /></PictureBoundary>
      </div>
      {skippable && !gone ? (
        <button type="button" aria-label={skipLabel} onClick={skip}
          style={{ ...fill, margin: 0, padding: 0, border: 0, background: "transparent", cursor: "pointer", outlineOffset: "calc(-1 * var(--hjm-focus-width))" }} />
      ) : null}
      {overlay ? null : <span className="hjm-visually-hidden" role="status">{said}</span>}
    </div>
  );
}

function Picture({ draw, clock }: Readonly<{ draw: (clock: SceneClock) => ReactNode; clock: SceneClock }>) {
  return <>{draw(clock)}</>;
}

/** A picture that throws costs the moment, not the page under it: the scene leaves and `onDone` still comes. */
class PictureBoundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override componentDidCatch() { this.props.onFail(); }
  override render() { return this.state.failed ? null : this.props.children; }
}
