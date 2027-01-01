"use client";

import { advanceSceneTime, sceneBackdropRecipe, sceneFrameDue } from "@hjmds/design-contracts/components/scene-backdrop";
import { Component, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { useHjmTheme } from "./provider.js";

/** The clock in seconds. Native hands a Reanimated shared value over here; a page has no UI thread, so it is listened to. */
export type SceneTime = Readonly<{
  value: number;
  /** Calls `draw` at once and again on every step. Returns what an effect returns to stop it. */
  onChange: (draw: (seconds: number) => void) => () => void;
}>;
export type SceneClock = Readonly<{
  time: SceneTime;
  /** False while the clock stands, so the scene can rest whatever else it moves. */
  moving: boolean;
  /** What to draw on, in CSS pixels: the backdrop's own size, or half of it with `resolutionScale={2}`. Never zero. */
  size: Readonly<{ width: number; height: number }>;
}>;
type RenderScene = (clock: SceneClock) => ReactNode;
export type SceneBackdropProps = Readonly<{
  /** The product's own scene: a canvas or elements moved from `time`. React does not render on a frame. Fill `size`. */
  renderScene: RenderScene;
  /** Which scene this is. A new key fades the next scene in; the same key draws in place. */
  sceneKey?: string | number;
  /** Stands in front of the scene in the normal layout, and gives the backdrop its size. */
  children?: ReactNode;
  /** False stops the clock. Out of the viewport and in a hidden page it stops by itself. */
  visible?: boolean;
  /** True stops the clock because the person asked for it. */
  paused?: boolean;
  /** True keeps a still picture. */
  lowPower?: boolean;
  /** Seconds the clock starts from: the one picture shown where nothing may move. Default 4. */
  stillTime?: number;
  /** Least milliseconds between two drawings. Default 0, every frame. */
  frameIntervalMs?: number;
  /** 2 draws at half size and enlarges: a quarter of the pixels. */
  resolutionScale?: 1 | 2;
  /** Names the scene as a picture. Without it the scene is decoration and is not read. */
  accessibilityLabel?: string;
  className?: string;
  /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/** SceneBackdrop (beta): the product's slow scene behind content. One a screen. The named scenes are Native only. */
export function SceneBackdrop({ children, className, layoutStyle, ...layer }: SceneBackdropProps) {
  const { palette } = useHjmTheme();
  return <div className={className} data-hjm-scene-backdrop="" style={{ ...layoutStyle, position: "relative", isolation: "isolate", overflow: "hidden", background: palette.theme.bg }}>
    <SceneLayer {...layer} />
    {children}
  </div>;
}

function createSceneTime(start: number) {
  let seconds = start;
  const draws = new Set<(seconds: number) => void>();
  const time: SceneTime = {
    get value() { return seconds; },
    onChange: (draw) => { draws.add(draw); draw(seconds); return () => { draws.delete(draw); }; },
  };
  return { time, set: (next: number) => { seconds = next; for (const draw of draws) draw(next); } };
}

function SceneLayer({ renderScene, sceneKey, visible = true, paused = false, lowPower = false, stillTime = sceneBackdropRecipe.stillTime,
  frameIntervalMs = 0, resolutionScale = 1, accessibilityLabel }: Omit<SceneBackdropProps, "children" | "className" | "layoutStyle">) {
  const { environment } = useHjmTheme();
  const host = useRef<HTMLDivElement>(null);
  const [clock] = useState(() => createSceneTime(stillTime));
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [seen, setSeen] = useState(false);
  const [pageVisible, setPageVisible] = useState(false);
  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const measure = () => setSize((now) => now.width === node.clientWidth && now.height === node.clientHeight ? now : { width: node.clientWidth, height: node.clientHeight });
    const page = () => setPageVisible(!document.hidden);
    measure(); page();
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
    if (!moving) return;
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
  return <div ref={host} {...(named ? { role: "img", "aria-label": accessibilityLabel } : { "aria-hidden": true })}
    // Under the content without wrapping it: the root isolates, so -1 stays above its ground.
    style={{ position: "absolute", inset: 0, zIndex: -1, pointerEvents: "none" }}>
    {size.width === 0 || size.height === 0 ? null
      : <ProductScene render={renderScene} sceneKey={sceneKey} resolutionScale={resolutionScale} reduced={reduced} clock={{ time: clock.time, moving, size }} />}
  </div>;
}

/** A scene that cannot be drawn costs the picture, not the product's content. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? null : this.props.children; }
}

/** A new `sceneKey` fades the next scene in over the last, which stays solid beneath it: fading both would show the ground. */
function ProductScene({ render, sceneKey, resolutionScale, reduced, clock }: Readonly<{
  render: RenderScene; sceneKey: string | number | undefined; resolutionScale: 1 | 2; reduced: boolean; clock: SceneClock;
}>) {
  const last = useRef(render);
  const [shown, setShown] = useState<Readonly<{ key: string | number | undefined; serial: number; fades: boolean; leaving: Readonly<{ serial: number; fades: boolean; render: RenderScene }> | null }>>(
    { key: sceneKey, serial: 0, fades: false, leaving: null });
  if (shown.key !== sceneKey) setShown({ key: sceneKey, serial: shown.serial + 1, fades: !reduced,
    leaving: reduced ? null : { serial: shown.serial, fades: shown.fades, render: last.current } });
  useEffect(() => { last.current = render; });
  const settle = useCallback((serial: number) => setShown((now) => now.serial === serial ? { ...now, leaving: null } : now), []);
  const size = { width: clock.size.width / resolutionScale, height: clock.size.height / resolutionScale };
  const layers = [...(shown.leaving ? [shown.leaving] : []), { serial: shown.serial, fades: shown.fades, render }];
  return <>{layers.map((layer) => <SceneFade key={layer.serial} serial={layer.serial} fades={layer.fades} onShown={settle}>
    <SceneBoundary><div style={{ position: "absolute", top: 0, left: 0, ...size, transformOrigin: "0 0", transform: resolutionScale === 1 ? undefined : `scale(${resolutionScale})` }}>
      <Drawing render={layer.render} clock={{ ...clock, size }} />
    </div></SceneBoundary>
  </SceneFade>)}</>;
}

// Called from a component of its own, so that the boundary above catches what the product throws.
function Drawing({ render, clock }: Readonly<{ render: RenderScene; clock: SceneClock }>) { return <>{render(clock)}</>; }

function SceneFade({ serial, fades, onShown, children }: Readonly<{ serial: number; fades: boolean; onShown: (serial: number) => void; children: ReactNode }>) {
  const layer = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!fades || !layer.current) return;
    if (typeof layer.current.animate !== "function") { onShown(serial); return; }
    const fade = layer.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: sceneBackdropRecipe.crossfade, easing: "ease-in-out" });
    fade.onfinish = () => onShown(serial);
    return () => { fade.onfinish = null; fade.cancel(); };
  }, [fades, onShown, serial]);
  return <div ref={layer} style={{ position: "absolute", inset: 0 }}>{children}</div>;
}
