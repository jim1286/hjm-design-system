// ImageViewer without react-native-reanimated, react-native-worklets and react-native-zoom-toolkit (which needs both): the
// same props, look and decisions as ./image-viewer, drawn with React Native's own Animated and Gesture Handler's
// callbacks on the JS thread. Why there is a second renderer, and why under its own export name: ./swipe-actions-core.
//
// Paging, zooming and panning follow react-native-zoom-toolkit 5.1.1 (Gallery and ResumableZoom), whose numbers are the
// constants below. Every value drawn here is native from the start: this thread sets it while a finger moves, and an
// animation, once started, runs without this thread.
//
// The plain React parts (validation, open and closing, frame, feedback, navigation, inspection controls) are those of
// ./image-viewer and ./internal/image-inspection; change both.
import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, Image, Platform, StyleSheet, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import X from "lucide-react-native/icons/x";
import { containerDefaults, containerRecipe } from "@hjmds/design-contracts/components/container";
import { resolveImageInspectionGeometry } from "@hjmds/design-contracts/components/image";
import { glyph, spacing } from "@hjmds/design-contracts/foundations";
import { iconButtonRecipe } from "@hjmds/design-contracts/recipes";
import { Button, IconButton } from "./actions.js";
import { SegmentedControl } from "./inputs.js";
import { ChevronGlyph, LucideGlyph } from "./internal/lucide-glyph.js";
import { OverlayPresenter, type OverlayPresenterProps } from "./internal/overlay-containment.js";
import { useOverlayGate } from "./internal/overlay-gate.js";
import { useViewerDismissal } from "./internal/viewer-dismissal.js";
import { useParkedQuestions } from "./internal/overlay-nesting.js";
import { useOverlayContainment } from "./internal/overlay-region-context.js";
import { Spinner } from "./internal/spinner.js";
import { useMeasureBeforePaint } from "./internal/use-measure-before-paint.js";
import { WindowStatusBar } from "./internal/window-status-bar.js";
import { Surface, Text } from "./primitives.js";
import { HjmNativeProvider, useHjmNativeTheme } from "./provider.js";
// Types only, so nothing of the Reanimated renderer is loaded: the two take the same props by construction.
import type { ImageViewerImageStatus, ImageViewerImageStatusEvent, ImageViewerInspection, ImageViewerItem, ImageViewerProps } from "./image-viewer.js";

export type { ImageViewerImageRenderProps, ImageViewerImageStatus, ImageViewerImageStatusEvent, ImageViewerInspection, ImageViewerItem, ImageViewerProps } from "./image-viewer.js";

// ---- Movement ----

/** Zoom Toolkit's Gallery defaults, which ./image-viewer leaves as they are. */
const MAX_SCALE = 6;
/** From this share of the maximum on, a double tap zooms out. */
const ZOOM_OUT_FROM = 0.8;
/** Pages kept mounted on each side of the shown one. */
const NEIGHBOURS = 2;
/** A tap this near the start or end of the stage turns the page. */
const TAP_EDGE = 44;
const TAP_DURATION = 250;
/** A swipe turns the page at any distance: this fast, at least this far, within this time of the drag's start. */
const SWIPE = { velocity: 500, distance: 20, time: 175 };
/** The page turn as ./image-viewer sets it, and Reanimated's default timing for the rest. */
const TURN_DURATION = 250;
const SETTLE_DURATION = 300;
const settleCurve = Easing.inOut(Easing.quad);

/** As in ./image-viewer: how far or how fast a photo is pulled down to close. */
const PULL_CLOSE_DISTANCE = 120;
const PULL_CLOSE_VELOCITY = 900;
const PULL_RETURN_DURATION = 200;
/** An owner that has not closed by then did not want to, and the photo goes back to its place. */
const CLOSE_REFUSED_AFTER = 400;

type Point = Readonly<{ x: number; y: number }>;
type Size = Readonly<{ width: number; height: number }>;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** How far a picture of `size` drawn at `scale` may leave the middle of a stage of `stage`. */
function panBounds(size: Size, stage: Size, scale: number): Point {
  return { x: Math.max(0, size.width * scale - stage.width) / 2, y: Math.max(0, size.height * scale - stage.height) / 2 };
}

const FRAME = 1000 / 60;

/**
 * Where a released picture goes, one position per frame until it stops or meets a bound: Reanimated's `withDecay` with
 * its defaults. Worked out ahead because the native decay knows no bounds.
 */
function flingPath(from: number, velocity: number, bound: number): readonly number[] {
  const path = [from];
  let position = from;
  let speed = velocity;
  for (let time = FRAME; Math.abs(speed) >= 1; time += FRAME) {
    speed *= Math.exp(-0.002 * 0.1 * time);
    position = clamp(position + (speed * FRAME) / 1000, -bound, bound);
    path.push(position);
    if (position === (velocity < 0 ? -bound : bound)) break;
  }
  return path;
}

/** The nearest of the shown page and its neighbours, which is as far as one drag goes. */
function nearestPage(position: number, page: number, count: number): number {
  let nearest = Math.max(0, page - 1);
  for (const candidate of [page, Math.min(count - 1, page + 1)]) {
    if (Math.abs(position - candidate) < Math.abs(position - nearest)) nearest = candidate;
  }
  return nearest;
}

/**
 * One native value and its position as this thread knows it (`at`): set by its own moves, reported by native while an
 * animation runs.
 */
function createTrack(initial: number) {
  // Native from the start: a value that one animation made native can only be drawn through native props afterwards.
  const value = new Animated.Value(initial, { useNativeDriver: true });
  type Run = { target: number; done: (() => void) | undefined; heard: boolean; listener: string };
  let running: Run | null = null;
  const track = {
    value,
    at: initial,
    halt(): void {
      const stopped = running;
      running = null;
      // Followed only while an animation runs: a later report would put an older position back.
      if (stopped) value.removeListener(stopped.listener);
      value.stopAnimation();
    },
    /** Follows a finger. For a position to stay at, `jump`. */
    set(next: number): void {
      track.halt();
      track.at = next;
      value.setValue(next);
    },
    jump(target: number, done?: () => void): void {
      track.set(target);
      // The end of an animation stopped just now is reported late and leaves React with that position, which it would
      // draw with its next commit. An animation that ends here reports after it.
      Animated.timing(value, { toValue: target, duration: 0, useNativeDriver: true }).start();
      done?.();
    },
    /** `done` is not called when something else moves the value before the end. */
    play(target: number, duration: number, curve: (time: number) => number, done?: () => void): void {
      if (!(duration > 0)) { track.jump(target, done); return; }
      track.halt();
      const run: Run = { target, done, heard: false, listener: value.addListener(({ value: position }) => { run.heard = true; track.at = position; }) };
      running = run;
      Animated.timing(value, { toValue: target, duration, easing: curve, useNativeDriver: true }).start(({ finished }) => {
        if (!finished || running !== run) return;
        track.halt();
        track.at = target;
        done?.();
      });
    },
    /**
     * For the start of a gesture. When this thread was busy, the gesture before it and this one arrive together, though
     * the animation between them had its time: no report of it has come yet. It counts as ended, or two swipes would turn
     * one page and a drag after a zoom would be dropped.
     */
    catchUp(): void {
      if (running && !running.heard) track.jump(running.target, running.done);
    },
  };
  return track;
}
type Track = ReturnType<typeof createTrack>;

function fling(track: Track, velocity: number, bound: number, still: boolean, done?: () => void) {
  const from = track.at;
  const path = still ? [clamp(from, -bound, bound)] : flingPath(from, velocity, bound);
  const last = path.length - 1;
  const target = path[last]!;
  const travel = target - from;
  // The native driver asks the curve for one value per frame, which is how the path was made.
  if (last < 1 || travel === 0) track.jump(target, done);
  else track.play(target, last * FRAME, time => (path[Math.round(time * last)]! - from) / travel, done);
}

/** The place of one picture: its middle from the middle of the stage, and its scale. */
const createZoom = () => ({ x: createTrack(0), y: createTrack(0), scale: createTrack(1) });
type Zoom = ReturnType<typeof createZoom>;
const tracksOf = (zoom: Zoom) => [zoom.x, zoom.y, zoom.scale];

// ---- Pages ----

type GalleryProps = Readonly<{
  items: readonly ImageViewerItem[];
  initialIndex: number;
  /** The stage. Every picture is laid out as large, so zooming and panning count from it. */
  size: Size;
  rtl: boolean;
  reduced: boolean;
  /** Also told the first page, as Zoom Toolkit does. */
  onIndexChange: (index: number) => void;
  pull: Track;
  onPull: (distance: number) => void;
  onPullEnd: (distance: number, velocity: number) => void;
  renderItem: (item: ImageViewerItem) => ReactNode;
}>;

type Pan = Readonly<{ pulling: boolean; page: number; x: number; y: number; absolute: Point; time: number }>;
/** `held`: the point of the picture under the fingers, in its own unscaled size. */
type Pinch = { readonly zoom: Zoom; readonly held: Point; readonly scale: number; readonly eventScale: number; readonly from: Point; focal: Point };

function Gallery({ items, initialIndex, size, rtl, reduced, onIndexChange, pull, onPull, onPullEnd, renderItem }: GalleryProps) {
  const { width, height } = size;
  const direction = rtl ? -1 : 1;
  const [index, setIndex] = useState(initialIndex);
  const [, redraw] = useReducer((count: number) => count + 1, 0);
  // The page as the gestures know it, ahead of React's.
  const active = useRef(initialIndex);
  // In pages, not points: a new stage size needs no new position.
  const [scroll] = useState(() => createTrack(initialIndex));
  const [zooms] = useState(() => new Map<number, Zoom>());
  const zoomOf = (page: number) => {
    let zoom = zooms.get(page);
    if (!zoom) zooms.set(page, zoom = createZoom());
    return zoom;
  };
  const pan = useRef<Pan | null>(null);
  const pinch = useRef<Pinch | null>(null);
  /** While a zoom settles, a drag is ignored to its end. */
  const locked = useRef(false);
  const heldLong = useRef(false);

  const report = useRef(onIndexChange);
  useLayoutEffect(() => { report.current = onIndexChange; });
  useEffect(() => { report.current(index); }, [index]);

  const resetZoom = useCallback(() => {
    // Only the shown page is ever zoomed. It gets new values, not its old ones put back: see `jump` about late reports.
    const zoom = zooms.get(active.current);
    if (zoom) for (const track of tracksOf(zoom)) track.halt();
    zooms.delete(active.current);
    pinch.current = null;
    pan.current = null;
    locked.current = false;
  }, [zooms]);
  const drawnFor = useRef(size);
  useLayoutEffect(() => {
    if (drawnFor.current.width === width && drawnFor.current.height === height) return;
    drawnFor.current = { width, height };
    // Only the zoom depends on the size. A drag or a page turn goes on: a label of more lines on the new page changes the
    // stage just after a turn, when the next swipe may have begun or ended.
    const drag = pan.current;
    resetZoom();
    pan.current = drag && { ...drag, x: 0, y: 0 };
    redraw();
  }, [width, height, resetZoom]);
  useLayoutEffect(() => {
    // Only when its effects run again (a tree shown after being hidden): the cleanup may have stopped it between pages.
    if (scroll.at !== active.current) scroll.jump(active.current);
    if (!zooms.has(active.current)) redraw();
    return () => { scroll.halt(); resetZoom(); };
  }, [scroll, zooms, resetZoom]);

  const land = (page: number) => {
    if (page === active.current) return;
    // The page left behind is whole again when it comes back.
    resetZoom();
    active.current = page;
    setIndex(page);
    // There and back before React rendered leaves the index as it was, and the page would keep its old zoom values.
    redraw();
  };
  const turnTo = (page: number, duration: number) => scroll.play(page, reduced ? 0 : duration, settleCurve, () => land(page));
  const catchUp = () => {
    for (const track of tracksOf(zoomOf(active.current))) track.catchUp();
    scroll.catchUp();
  };
  const boundsAt = (scale: number) => panBounds(size, size, scale);
  const settleZoom = (zoom: Zoom, to: Readonly<{ x: number; y: number; scale: number }>) => {
    const bounds = boundsAt(to.scale);
    const duration = reduced ? 0 : SETTLE_DURATION;
    locked.current = true;
    zoom.x.play(clamp(to.x, -bounds.x, bounds.x), duration, settleCurve);
    zoom.y.play(clamp(to.y, -bounds.y, bounds.y), duration, settleCurve);
    zoom.scale.play(to.scale, duration, settleCurve, () => { locked.current = false; });
  };
  const fromMiddle = (x: number, y: number): Point => ({ x: x - width / 2, y: y - height / 2 });
  /** The point of the picture drawn at `at`. */
  const pointUnder = (zoom: Zoom, at: Point): Point => ({ x: (at.x - zoom.x.at) / zoom.scale.at, y: (at.y - zoom.y.at) / zoom.scale.at });

  type PinchEvent = Readonly<{ focalX: number; focalY: number; scale: number; numberOfPointers: number }>;
  const startPinch = (event: PinchEvent) => {
    catchUp();
    const zoom = zoomOf(active.current);
    for (const track of tracksOf(zoom)) track.halt();
    locked.current = false;
    const focal = fromMiddle(event.focalX, event.focalY);
    pinch.current = { zoom, held: pointUnder(zoom, focal), scale: zoom.scale.at, eventScale: event.scale, from: focal, focal };
  };
  const endPinch = () => {
    const session = pinch.current;
    pinch.current = null;
    if (!session) return;
    const { zoom, held, focal, from } = session;
    const scale = clamp(zoom.scale.at, 1, MAX_SCALE);
    const beyond = zoom.scale.at > MAX_SCALE ? (focal.y - from.y) / 2 : 0;
    settleZoom(zoom, {
      x: zoom.x.at - held.x * (scale - zoom.scale.at),
      y: zoom.y.at - held.y * (scale - zoom.scale.at) + beyond,
      scale,
    });
  };

  // Measured on the stage, which stands still, never on the moving picture: an event would be in the coordinates of
  // wherever native had the picture, and this thread may know an older place.
  const pinchGesture = Gesture.Pinch()
    // Without it Gesture Handler sends the events to Reanimated: the worklets Babel plugin marks these callbacks too.
    .runOnJS(true)
    .onStart(startPinch)
    .onUpdate((event) => {
      // With one finger left the native pinch goes on around that finger. A second one starts anew.
      if (event.numberOfPointers === 1) { endPinch(); return; }
      if (!pinch.current) startPinch(event);
      const session = pinch.current!;
      const { zoom, held } = session;
      session.focal = fromMiddle(event.focalX, event.focalY);
      const scale = (session.scale * event.scale) / session.eventScale;
      const bounds = boundsAt(scale);
      zoom.x.set(clamp(session.focal.x - held.x * scale, -bounds.x, bounds.x));
      zoom.y.set(clamp(session.focal.y - held.y * scale, -bounds.y, bounds.y));
      // Past both limits while the fingers are down; `endPinch` brings it back.
      zoom.scale.set(scale);
    })
    .onEnd(endPinch);

  const panGesture = Gesture.Pan()
    .runOnJS(true)
    .maxPointers(1)
    .onStart((event) => {
      pan.current = null;
      catchUp();
      if (locked.current) return;
      const zoom = zoomOf(active.current);
      zoom.x.halt();
      zoom.y.halt();
      scroll.halt();
      pan.current = {
        // Decided once: a vertical drag of a picture at rest pulls it, any other pans it and turns the page past its edge.
        pulling: Math.abs(event.velocityY) > Math.abs(event.velocityX) && zoom.scale.at === 1,
        page: scroll.at, x: zoom.x.at, y: zoom.y.at,
        absolute: { x: event.absoluteX, y: event.absoluteY }, time: Date.now(),
      };
    })
    .onUpdate((event) => {
      const session = pan.current;
      if (!session) return;
      if (session.pulling) { onPull(event.translationY); return; }
      const zoom = zoomOf(active.current);
      const bounds = boundsAt(zoom.scale.at);
      const x = session.x + event.translationX;
      const y = session.y + event.translationY;
      const inside = clamp(x, -bounds.x, bounds.x);
      zoom.x.set(inside);
      zoom.y.set(clamp(y, -bounds.y, bounds.y));
      // What the picture cannot take moves the pages.
      scroll.set(clamp(session.page - (direction * (x - inside)) / width, 0, items.length - 1));
    })
    .onEnd((event) => {
      const session = pan.current;
      pan.current = null;
      if (!session) return;
      const page = active.current;
      if (session.pulling) {
        // The drag may have caught a page on its way.
        if (scroll.at !== page) turnTo(nearestPage(scroll.at, page, items.length), TURN_DURATION);
        onPullEnd(event.translationY, event.velocityY);
        return;
      }
      const zoom = zoomOf(page);
      const bounds = boundsAt(zoom.scale.at);
      // The native clock below knows a quick drag whose end reached this thread late.
      const quick = Date.now() - session.time <= SWIPE.time || !heldLong.current;
      const far = Math.abs(event.absoluteX - session.absolute.x) >= SWIPE.distance;
      const fast = Math.abs(event.velocityX) >= SWIPE.velocity;
      const toward = Math.sign(event.velocityX);
      // A zoomed picture has to be at that edge already.
      const swiped = quick && far && fast && zoom.x.at === toward * bounds.x;
      turnTo(swiped ? clamp(page - direction * toward, 0, items.length - 1) : nearestPage(scroll.at, page, items.length), TURN_DURATION);
      if (active.current !== page) return; // Turned at once, for reduced motion: this picture is out of sight.
      fling(zoom.x, event.velocityX, bounds.x, reduced);
      fling(zoom.y, event.velocityY, bounds.y, reduced);
    });

  // Gesture events carry no time, and this thread may take a whole drag at once or its end late. Native keeps this one,
  // and its events keep their order among the others.
  const clock = Gesture.LongPress()
    .runOnJS(true)
    .minDuration(SWIPE.time)
    .maxDistance(100_000)
    .shouldCancelWhenOutside(false)
    .onBegin(() => { heldLong.current = false; })
    .onStart(() => { heldLong.current = true; });

  const doubleTap = Gesture.Tap()
    .runOnJS(true)
    .numberOfTaps(2)
    .maxDuration(TAP_DURATION)
    .onEnd((event, success) => {
      if (!success) return;
      catchUp();
      const zoom = zoomOf(active.current);
      const held = pointUnder(zoom, fromMiddle(event.x, event.y));
      const scale = zoom.scale.at >= MAX_SCALE * ZOOM_OUT_FROM ? 1 : MAX_SCALE;
      settleZoom(zoom, { x: zoom.x.at - held.x * (scale - zoom.scale.at), y: zoom.y.at - held.y * (scale - zoom.scale.at), scale });
    });
  const tap = Gesture.Tap()
    .runOnJS(true)
    .maxDuration(TAP_DURATION)
    .onEnd((event, success) => {
      if (!success) return;
      catchUp();
      const step = event.x <= TAP_EDGE ? -1 : event.x >= width - TAP_EDGE ? 1 : 0;
      const page = clamp(active.current + direction * step, 0, items.length - 1);
      if (page !== active.current) turnTo(page, 0);
    });
  const gesture = Gesture.Simultaneous(clock, Gesture.Race(panGesture, pinchGesture, Gesture.Exclusive(doubleTap, tap)));

  const strip = useMemo(() => Animated.multiply(scroll.value, -direction * width), [scroll, direction, width]);
  const shrink = useMemo(() => pull.value.interpolate<number>({ inputRange: [0, PULL_CLOSE_DISTANCE * 3], outputRange: [1, 0.85], extrapolate: "clamp" }), [pull]);

  return <View style={{ flex: 1, overflow: "hidden" }}>
    {/* Clips here too, as Zoom Toolkit's Gallery does within the pulled view: the parent keeps its size, and the
        neighbours would show in the room a shrinking page leaves at its sides. */}
    <Animated.View style={[StyleSheet.absoluteFill, { overflow: "hidden", transform: [{ translateY: pull.value }, { scale: shrink }] }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: strip }] }]}>
        {items.map((item, page) => {
          if (Math.abs(page - index) > NEIGHBOURS) return null;
          const zoom = zoomOf(page);
          // Placed by transform: `left` changes sides in a right-to-left app.
          return <View key={item.id} style={[StyleSheet.absoluteFill, { overflow: "hidden", justifyContent: "center", alignItems: "center", transform: [{ translateX: direction * page * width }] }]}>
            <Animated.View style={{ transform: [{ translateX: zoom.x.value }, { translateY: zoom.y.value }, { scale: zoom.scale.value }] }}>{renderItem(item)}</Animated.View>
          </View>;
        })}
      </Animated.View>
    </Animated.View>
    <GestureDetector gesture={gesture}><View collapsable={false} style={StyleSheet.absoluteFill} /></GestureDetector>
  </View>;
}

// ---- One picture ----

type ViewerImageProps = {
  item: ImageViewerItem; width: number; height: number;
  renderImage?: ImageViewerProps["renderImage"];
  onImageStatusChange?: ImageViewerProps["onImageStatusChange"];
};

function ViewerImage({ item, width, height, renderImage, onImageStatusChange }: ViewerImageProps) {
  const [status, setStatus] = useState<ImageViewerImageStatus>("loading");
  const currentStatus = useRef<ImageViewerImageStatus>("loading");
  const alive = useRef(false);
  const notify = useRef(onImageStatusChange);
  useLayoutEffect(() => { notify.current = onImageStatusChange; });
  useLayoutEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);
  useEffect(() => { notify.current?.({ item, status }); }, [item.id, item.uri, status]);
  const report = (next: "ready" | "error") => {
    // Failure is terminal until explicit retry: some native hosts send a late load for a request that failed.
    if (!alive.current || currentStatus.current === "error" || currentStatus.current === next) return;
    currentStatus.current = next;
    setStatus(next);
  };
  const onReady = () => report("ready");
  const onError = () => report("error");
  return <View style={{ width, height, justifyContent: "center", alignItems: "center" }}>
    {renderImage ? renderImage({ item, width, height, onReady, onError }) :
      <Image source={{ uri: item.uri }} accessibilityLabel={item.label}
        resizeMode="contain" style={{ width, height }} onLoad={onReady} onError={onError} />}
  </View>;
}

// ---- Inspection ----

/** ./internal/image-inspection without Zoom Toolkit: a picture at a fixed size, panned by drag or by its buttons. */
function ImageInspectionCore({ imageSize, config, controlsInset, feedbackLabels, renderImage }: {
  imageSize: Size;
  config: ImageViewerInspection;
  controlsInset: { paddingLeft: number; paddingRight: number };
  feedbackLabels: { loading: string; error: string; retry: string };
  renderImage: (width: number, height: number, report: (status: ImageViewerImageStatus) => void) => ReactNode;
}) {
  const reduced = useHjmNativeTheme().environment.reducedMotion;
  const [viewport, setViewport] = useState<Size>({ width: 0, height: 0 });
  // Read before the first paint, so the image is there with its controls (2026-12-23).
  const stageRef = useRef<ComponentRef<typeof View>>(null);
  useMeasureBeforePaint(stageRef, viewport.width === 0, ({ width, height }) => { if (height > 0) setViewport({ width, height }); });
  const [attempt, setAttempt] = useState(0);
  const geometry = viewport.width > 0 && viewport.height > 0
    ? resolveImageInspectionGeometry(imageSize, viewport, config.mode) : null;
  const bounds = geometry?.panBounds ?? { x: 0, y: 0 };
  const key = JSON.stringify([viewport.width, viewport.height, config.mode, attempt]);
  // One pair of values for each host, so a late report about the last one cannot move this one.
  const identity = useMemo(() => ({ x: createTrack(0), y: createTrack(0) }), [key]);
  const active = useRef<object | null>(null);
  useLayoutEffect(() => {
    active.current = identity;
    return () => {
      active.current = null;
      identity.x.halt();
      identity.y.halt();
    };
  }, [identity]);
  const from = useRef<Point>({ x: 0, y: 0 });
  const [reported, setReported] = useState<{ identity: object; status: ImageViewerImageStatus } | null>(null);
  const [position, setPosition] = useState<{ identity: object; x: number; y: number }>({ identity, x: 0, y: 0 });
  const status = reported?.identity === identity ? reported.status : "loading";
  const ready = status === "ready";
  function commitPosition(x: number, y: number) {
    if (active.current !== identity) return;
    setPosition({ identity, x, y });
    // iOS does not read React Native live regions; announce only completed user
    // movements, never every animation frame or initial layout measurement.
    if (Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(config.getPositionText({ x, y, maxX: bounds.x, maxY: bounds.y }));
  }
  function moveTo(x: number, y: number) {
    identity.x.jump(clamp(x, -bounds.x, bounds.x));
    identity.y.jump(clamp(y, -bounds.y, bounds.y));
    commitPosition(0 - identity.x.at, 0 - identity.y.at);
  }
  function move(dx: number, dy: number) {
    if (!ready || !geometry) return;
    // Viewport-sized steps retain 20% context for inspecting seams. Physical directions do not mirror in RTL.
    moveTo(identity.x.at - dx * viewport.width * 0.8, identity.y.at - dy * viewport.height * 0.8);
  }
  const pan = Gesture.Pan()
    .runOnJS(true)
    .enabled(ready)
    .maxPointers(1)
    .onStart(() => {
      for (const track of [identity.x, identity.y]) { track.catchUp(); track.halt(); }
      from.current = { x: identity.x.at, y: identity.y.at };
    })
    .onUpdate((event) => {
      identity.x.set(clamp(from.current.x + event.translationX, -bounds.x, bounds.x));
      identity.y.set(clamp(from.current.y + event.translationY, -bounds.y, bounds.y));
    })
    .onEnd((event) => {
      // As Zoom Toolkit: a finger let go past an edge leaves the picture at that edge, whatever its speed.
      const carried = (start: number, moved: number, velocity: number, bound: number) => (Math.abs(start + moved) <= bound ? velocity : 0);
      let moving = 2;
      const stopped = () => { if (--moving === 0) commitPosition(0 - identity.x.at, 0 - identity.y.at); };
      fling(identity.x, carried(from.current.x, event.translationX, event.velocityX, bounds.x), bounds.x, reduced, stopped);
      fling(identity.y, carried(from.current.y, event.translationY, event.velocityY, bounds.y), bounds.y, reduced, stopped);
    });
  const positionText = config.getPositionText({ x: position.identity === identity ? position.x : 0,
    y: position.identity === identity ? position.y : 0, maxX: bounds.x, maxY: bounds.y });
  if (!positionText.trim()) throw new TypeError("Image inspection position text must not be empty");
  return <View style={{ flex: 1, minHeight: 0 }}>
    <View ref={stageRef} style={{ flex: 1, minHeight: 0, overflow: "hidden" }} onLayout={event => {
      const { width, height } = event.nativeEvent.layout;
      // The same size keeps its object, and 0 is a hidden parent's answer.
      if (width > 0 && height > 0) setViewport(previous => previous.width === width && previous.height === height ? previous : { width, height });
    }}>
      {geometry ? <View key={key} style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <GestureDetector gesture={pan}><Animated.View style={{ width: geometry.width, height: geometry.height, transform: [{ translateX: identity.x.value }, { translateY: identity.y.value }] }}>
          {renderImage(geometry.width, geometry.height, next => setReported({ identity, status: next }))}
        </Animated.View></GestureDetector>
      </View> : null}
      {status !== "ready" ? <View pointerEvents="box-none" style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, justifyContent: "center", alignItems: "center", ...controlsInset }}>
        <Surface padding="md"><Text accessibilityLiveRegion={status === "error" ? "assertive" : "polite"}>{status === "error" ? feedbackLabels.error : feedbackLabels.loading}</Text>
          {status === "error" ? <Button growWithContent onPress={() => setAttempt(value => value + 1)}>{feedbackLabels.retry}</Button> : null}
        </Surface>
      </View> : null}
    </View>
    <View style={controlsInset}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs }}>
        <Button growWithContent tone="ghost" disabled={!ready || !bounds.x} onPress={() => move(-1, 0)}>{config.labels.left}</Button>
        <Button growWithContent tone="ghost" disabled={!ready || !bounds.x} onPress={() => move(1, 0)}>{config.labels.right}</Button>
        <Button growWithContent tone="ghost" disabled={!ready || !bounds.y} onPress={() => move(0, -1)}>{config.labels.up}</Button>
        <Button growWithContent tone="ghost" disabled={!ready || !bounds.y} onPress={() => move(0, 1)}>{config.labels.down}</Button>
        <Button growWithContent tone="ghost" disabled={!ready} onPress={() => { if (ready) moveTo(0, 0); }}>{config.labels.center}</Button>
      </View>
      {/* A stable caption height prevents status wrapping from resizing the image
          and resetting the pan that the user just requested. */}
      <Text accessibilityLiveRegion="polite" accessibilityLabel={positionText} numberOfLines={1} variant="caption">{positionText}</Text>
    </View>
  </View>;
}

// ---- Viewer ----

function validateImageViewer(props: ImageViewerProps) {
  if (!props.items.length || new Set(props.items.map(item => item.id)).size !== props.items.length ||
    props.items.some(item => !item.id.trim() || !item.uri.trim() || !item.label.trim()) ||
    [props.closeLabel, props.previousLabel, props.nextLabel, props.loadingLabel, props.errorLabel, props.retryLabel].some(label => !label.trim()) ||
    !Number.isInteger(props.initialIndex ?? 0) || (props.initialIndex ?? 0) < 0 || (props.initialIndex ?? 0) >= props.items.length) {
    throw new TypeError("ImageViewer needs named images, localized controls and a valid index");
  }
  if (props.inspection) {
    if (!["fit", "double", "pixels"].includes(props.inspection.mode) ||
      Object.values(props.inspection.labels).some(label => !label.trim()) ||
      props.items.some(item => !Number.isFinite(item.width) || !Number.isFinite(item.height) || (item.width ?? 0) <= 0 || (item.height ?? 0) <= 0)) {
      throw new TypeError("Image inspection requires a valid mode, labels and intrinsic image sizes");
    }
  }
}

/**
 * See the file header and ./image-viewer, which has the reasons for each step here. Like it, this loads any address an
 * item names: a host of untrusted code passes a `renderImage` that checks them.
 */
export function ImageViewerCore(props: ImageViewerProps) {
  const { shown, capture } = useOverlayGate({ open: props.open, notifyLeave: () => props.onClose() });
  if (shown) validateImageViewer(props);
  const [view, setView] = useState({ up: shown, mounted: shown, visit: 0 });
  // Opened again on its way down, it waits for the old window.
  const current = shown && !view.up && !view.mounted ? { up: true, mounted: true, visit: view.visit + 1 }
    : !shown && view.up ? { ...view, up: false } : view;
  if (current !== view) setView(current);
  // Owners often empty `items` as they close; the closing window keeps the photos it showed. `actions` stays live.
  const last = useRef(props);
  if (current.up) last.current = props;
  const down = useViewerDismissal({ open: props.open, shown, up: current.up, mounted: current.mounted, capture, onDismissComplete: props.onDismissComplete,
    unmount: () => setView(previous => previous.up ? previous : { ...previous, mounted: false }) });
  const closing = current.mounted && !current.up;
  // Kept here, not by the window: that one goes with the viewer, and a question opened from `actions` may outlive it.
  const parked = useParkedQuestions(current.up);
  if (!current.mounted) return null;
  const { onImageStatusChange, onIndexChange, ...photos } = last.current;
  // A closed viewer reports nothing more to its product.
  const session: ImageViewerProps = closing ? { ...photos, actions: props.actions, onClose: () => undefined } : last.current;
  // Photo presentation stays black in every product and system theme; the product keeps its other dark roles.
  return <HjmNativeProvider theme="dark" brandPalette={{ dark: { bg: "#000000" } }} brandPaletteMode="extend">
    <ImageViewerWindow parked={parked} visible={!closing} onDismiss={down}
      onRequestClose={session.onClose} supportedOrientations={session.supportedOrientations}>
      <ImageViewerSession key={JSON.stringify([current.visit, session.items.map(item => [item.id, item.uri, item.width, item.height])])} {...session} closing={closing} />
    </ImageViewerWindow>
  </HjmNativeProvider>;
}

/** Inside an OverlayRegion the viewer fills the region and nothing outside it; elsewhere it is a full-screen Modal. */
function ImageViewerWindow({ children, ...props }: Pick<OverlayPresenterProps, "parked" | "visible" | "onDismiss" | "onRequestClose" | "supportedOrientations"> & Readonly<{ children: ReactNode }>) {
  const { environment } = useHjmNativeTheme();
  return <OverlayPresenter {...props} presentationStyle="fullScreen" animationType={environment.reducedMotion ? "none" : "fade"}>{children}</OverlayPresenter>;
}

function ImageViewerSession(props: ImageViewerProps & Readonly<{ closing: boolean }>) {
  const theme = useHjmNativeTheme();
  const reduced = theme.environment.reducedMotion;
  const containment = useOverlayContainment();
  const gutter = containerRecipe.gutters[containerDefaults.gutter];
  // Landscape cutouts are physical edges, independent of text direction. Keep
  // controls inside them while the photograph can use the full gallery width.
  const controlInsets = {
    paddingLeft: gutter + (props.safeAreaInsets.left ?? 0),
    paddingRight: gutter + (props.safeAreaInsets.right ?? 0),
  };
  const { width, height } = useWindowDimensions();
  // Measure remaining space after controls and safe areas; a screen-height ratio clips large text.
  const [viewport, setViewport] = useState<Size>({ width, height: height * 0.6 });
  // Before the first paint: from onLayout alone the photo was drawn for 60% of the window and then changed size.
  const stageRef = useRef<ComponentRef<typeof View>>(null), stageMeasured = useRef(false);
  const fitStage = (stage: Size) => {
    if (stage.width <= 0 || stage.height <= 0) return;
    stageMeasured.current = true;
    setViewport(previous => previous.width === stage.width && previous.height === stage.height ? previous : { width: stage.width, height: stage.height });
  };
  useMeasureBeforePaint(stageRef, () => !stageMeasured.current, fitStage);
  const [index, setIndex] = useState(props.initialIndex ?? 0);
  const [galleryKey, setGalleryKey] = useState(0);
  const [statuses, setStatuses] = useState<ReadonlyMap<string, ImageViewerImageStatus>>(new Map());
  const currentIndex = Math.min(index, props.items.length - 1);

  // Pulling a photo at rest down closes the viewer; the photo follows the finger and the chrome fades.
  const [pull] = useState(() => createTrack(0));
  const refused = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useLayoutEffect(() => {
    if (pull.at !== 0) pull.jump(0); // Shown again after being hidden in the middle of a pull.
    return () => { clearTimeout(refused.current); pull.halt(); };
  }, [pull]);
  const putBack = () => pull.play(0, reduced ? 0 : PULL_RETURN_DURATION, settleCurve);
  const onPull = (distance: number) => { clearTimeout(refused.current); pull.set(distance); };
  const onPullEnd = (distance: number, velocity: number) => {
    clearTimeout(refused.current);
    // Only a downward pull closes; an upward pull just springs back.
    if (!(distance > PULL_CLOSE_DISTANCE || velocity > PULL_CLOSE_VELOCITY)) { putBack(); return; }
    refused.current = setTimeout(putBack, CLOSE_REFUSED_AFTER);
    props.onClose();
  };
  const chromeOpacity = useMemo(() => pull.value.interpolate<number>({ inputRange: [0, PULL_CLOSE_DISTANCE], outputRange: [1, 0.2], extrapolate: "clamp" }), [pull]);

  // The product hears of the photo a session starts at, then of a change only, as ./image-viewer tells it.
  const reported = useRef<number | null>(null);
  const report = (next: number) => {
    if (reported.current === next) return;
    reported.current = next;
    props.onIndexChange?.(next);
  };
  useEffect(() => { report(index); }, []);
  const change = (next: number) => { setIndex(next); report(next); };
  // Accessible buttons remount at the selected index; paging must not require a swipe.
  const resetImages = () => {
    setStatuses(new Map());
    setGalleryKey(value => value + 1);
    // The new gallery knows nothing of a pull the old one had begun.
    if (pull.at !== 0) pull.jump(0);
  };
  const navigate = (next: number) => { change(next); resetImages(); };
  const currentItem = props.items[currentIndex]!;
  const caption = currentItem.caption === undefined ? currentItem.label : currentItem.caption?.trim();
  const currentStatus = statuses.get(props.items[currentIndex]!.id) ?? "loading";
  useEffect(() => {
    if (currentStatus === "error" && Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(props.errorLabel);
  }, [currentStatus, currentIndex, props.errorLabel]);
  const reportImageStatus = (event: ImageViewerImageStatusEvent) => {
    setStatuses(previous => new Map(previous).set(event.item.id, event.status));
    props.onImageStatusChange?.(event);
  };
  return <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.colors.bg }}>
    {/* The black runs under the status bar of a window. In a region the bar is the host's, and a host of untrusted code
        may refuse the native module behind it, which would end the viewer. */}
    {containment === null ? <WindowStatusBar barStyle="light-content" /> : null}
    <View accessibilityViewIsModal {...(props.closing ? { pointerEvents: "none" as const } : {})} style={{ flex: 1, paddingTop: props.safeAreaInsets.top, paddingBottom: props.safeAreaInsets.bottom }}>
      {/* Controls and caption share the page gutter; the image area stays full-bleed so zoom keeps the whole width. */}
      <Animated.View style={{ ...controlInsets, flexDirection: "row", justifyContent: "flex-start", opacity: chromeOpacity }}>
        <IconButton label={props.closeLabel} tone="ghost" onPress={props.onClose}><LucideGlyph icon={X} size={glyph[iconButtonRecipe.sizes.medium.glyph]} color={theme.colors.text} /></IconButton>
        {props.actions ? <View style={{ flex: 1, alignItems: "flex-end" }}>{props.actions}</View> : null}
      </Animated.View>
      {props.inspection ? <View style={controlInsets}><SegmentedControl label={props.inspection.labels.mode}
        value={props.inspection.mode} onValueChange={props.inspection.onModeChange}
        items={[{ value: "fit", label: props.inspection.labels.fit }, { value: "double", label: props.inspection.labels.double }, { value: "pixels", label: props.inspection.labels.pixels }]} /></View> : null}
      {props.inspection ? <ImageInspectionCore key={`${currentIndex}:${props.inspection.mode}`} config={props.inspection}
        imageSize={{ width: props.items[currentIndex]!.width!, height: props.items[currentIndex]!.height! }} controlsInset={controlInsets}
        feedbackLabels={{ loading: props.loadingLabel, error: props.errorLabel, retry: props.retryLabel }}
        renderImage={(width, height, report) => <ViewerImage item={props.items[currentIndex]!} width={width} height={height}
          renderImage={props.renderImage} onImageStatusChange={event => { report(event.status); reportImageStatus(event); }} />} /> : <View ref={stageRef} style={{ flex: 1 }} onLayout={event => fitStage(event.nativeEvent.layout)}>
        <Gallery key={galleryKey} items={props.items} initialIndex={currentIndex} size={viewport}
          rtl={theme.environment.direction === "rtl"} reduced={reduced} onIndexChange={change}
          pull={pull} onPull={onPull} onPullEnd={onPullEnd}
          renderItem={item => <ViewerImage key={item.uri} item={item} width={viewport.width} height={viewport.height}
            renderImage={props.renderImage} onImageStatusChange={reportImageStatus} />} />
        {/* The gallery's gesture layer lies above its pictures. Feedback stands beside the gallery, not in a page, so
            retry receives touches; an opaque surface keeps the copy legible over photo pixels. */}
        {currentStatus !== "ready" ? <View pointerEvents="box-none" style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, justifyContent: "center", alignItems: "center", ...controlInsets }}>
          <Surface padding="md">
            {currentStatus === "error" ? <View><Text accessibilityLiveRegion="assertive">{props.errorLabel}</Text><Button growWithContent onPress={resetImages}>{props.retryLabel}</Button></View>
              : <Spinner label={props.loadingLabel} />}
          </Surface>
        </View> : null}
      </View>}
      <Animated.View style={{ flexDirection: "row", alignItems: "center", gap: theme.tokens.spacing.sm, ...controlInsets, paddingTop: theme.tokens.spacing.sm, opacity: chromeOpacity }}>
        {props.items.length > 1 ? <IconButton label={props.previousLabel} tone="ghost" disabled={currentIndex === 0} onPress={() => navigate(currentIndex - 1)}><ChevronGlyph direction="start" size={glyph[iconButtonRecipe.sizes.medium.glyph]} color={theme.colors.text} /></IconButton> : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          {caption ? <Text variant="caption" align="center" numberOfLines={2} accessibilityLiveRegion="polite">{caption}</Text>
            // Paging still says which photo came.
            : <View accessible accessibilityLabel={currentItem.label} accessibilityLiveRegion="polite" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }} />}
          {props.items.length > 1 ? <Text variant="caption" tone="muted" numeric="tabular" align="center">{`${currentIndex + 1}/${props.items.length}`}</Text> : null}
        </View>
        {props.items.length > 1 ? <IconButton label={props.nextLabel} tone="ghost" disabled={currentIndex >= props.items.length - 1} onPress={() => navigate(currentIndex + 1)}><ChevronGlyph direction="end" size={glyph[iconButtonRecipe.sizes.medium.glyph]} color={theme.colors.text} /></IconButton> : null}
      </Animated.View>
    </View>
  </GestureHandlerRootView>;
}
